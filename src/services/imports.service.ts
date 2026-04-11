/**
 * Basira AI - Imports Service
 * خدمة الاستيراد — خط الاستيعاب التشغيلي الكامل
 *
 * دورة الحياة: رفع ← تحقق ← اقتراح ربط ← حفظ ربط ← بدء استيراد ← اكتمال
 * يدعم: chunked processing, deduplication, idempotency, rollback, retry
 */

import { createClient } from '@/lib/supabase/server'
import { uploadFile as storageUpload } from '@/lib/supabase/storage'
import type {
  DatasetImport,
  ImportLog,
  DatasetImportWithLogs,
  ImportStatusType,
} from '@/types/database'
import { toJsonb, toJsonbArray, fromJsonb } from '@/types/database'
import type { FilterParams } from '@/types/common'
import type {
  ColumnMapping,
  ColumnMappingEntry,
  TargetField,
  FileValidationResult,
  ImportValidationError,
  ImportProgress,
  ImportLogEntry,
  ImportSettings,
} from '@/types/imports'

// ============================================================================
// الثوابت — Constants
// ============================================================================

const STORAGE_BUCKET = 'imports'
const DEFAULT_BATCH_SIZE = 500
const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB
const ALLOWED_EXTENSIONS = ['.csv', '.tsv']

/** الحقول المستهدفة المطلوبة */
const REQUIRED_TARGET_FIELDS: TargetField[] = [
  'transaction_date',
  'price',
  'area_sqm',
]

/** خريطة الاقتراحات التلقائية لربط الاعمدة */
const COLUMN_SUGGESTION_MAP: Record<string, TargetField> = {
  // عربي
  'تاريخ': 'transaction_date',
  'تاريخ الصفقة': 'transaction_date',
  'السعر': 'price',
  'المبلغ': 'price',
  'القيمة': 'price',
  'المساحة': 'area_sqm',
  'مساحة': 'area_sqm',
  'سعر المتر': 'price_per_sqm',
  'سعر المتر المربع': 'price_per_sqm',
  'الحي': 'neighborhood_name_ar',
  'اسم الحي': 'neighborhood_name_ar',
  'المنطقة': 'district_name',
  'المدينة': 'city_name',
  'النوع': 'property_type',
  'نوع العقار': 'property_type',
  'المصدر': 'source',
  // انجليزي
  'date': 'transaction_date',
  'transaction_date': 'transaction_date',
  'price': 'price',
  'amount': 'price',
  'total_price': 'price',
  'area': 'area_sqm',
  'area_sqm': 'area_sqm',
  'size': 'area_sqm',
  'price_per_sqm': 'price_per_sqm',
  'price_sqm': 'price_per_sqm',
  'neighborhood': 'neighborhood_name',
  'neighborhood_name': 'neighborhood_name',
  'district': 'district_name',
  'city': 'city_name',
  'property_type': 'property_type',
  'type': 'property_type',
  'source': 'source',
  'lat': 'latitude',
  'latitude': 'latitude',
  'lng': 'longitude',
  'longitude': 'longitude',
  'lon': 'longitude',
}

// ============================================================================
// رفع الملف — File Upload
// ============================================================================

/**
 * رفع ملف CSV/TSV وانشاء سجل استيراد
 *
 * @returns سجل الاستيراد المنشأ
 */
export async function uploadFile(
  file: File,
  organizationId: string,
  userId: string
): Promise<DatasetImport> {
  const supabase = await createClient()

  // التحقق من الامتداد
  const ext = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error(`نوع الملف غير مدعوم. الانواع المسموحة: ${ALLOWED_EXTENSIONS.join(', ')}`)
  }

  // التحقق من الحجم
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`حجم الملف يتجاوز الحد الاقصى (${MAX_FILE_SIZE / 1024 / 1024} ميجابايت)`)
  }

  // توليد مفتاح عدم التكرار — مستقر (بدون طابع زمني) لكي تعمل
  // الحماية من اعادة المعالجة في startImport()
  const idempotencyKey = `${organizationId}_${file.name}_${file.size}`

  // رفع الملف الى Supabase Storage
  const filePath = `${organizationId}/${Date.now()}_${file.name}`
  await storageUpload(STORAGE_BUCKET, filePath, file, {
    contentType: file.type || 'text/csv',
  })

  // انشاء سجل الاستيراد
  const { data: importRecord, error } = await supabase
    .from('dataset_imports')
    .insert({
      organization_id: organizationId,
      uploaded_by: userId,
      file_name: file.name,
      file_path: filePath,
      file_size: file.size,
      status: 'pending' as ImportStatusType,
      imported_rows: 0,
      failed_rows: 0,
      duplicate_rows: 0,
      idempotency_key: idempotencyKey,
    })
    .select()
    .single()

  if (error) throw error

  await addLog(importRecord.id, 'info', `تم رفع الملف: ${file.name} (${formatFileSize(file.size)})`)

  return importRecord
}

// ============================================================================
// التحقق من الملف — File Validation
// ============================================================================

/**
 * التحقق من صحة الملف (الاعمدة، عدد الصفوف، البنية)
 */
export async function validateFile(importId: string): Promise<FileValidationResult> {
  const supabase = await createClient()

  // تحديث الحالة
  await updateStatus(importId, 'validating')
  await addLog(importId, 'info', 'بدء التحقق من الملف')

  // جلب سجل الاستيراد
  const { data: record, error: fetchError } = await supabase
    .from('dataset_imports')
    .select('*')
    .eq('id', importId)
    .single()

  if (fetchError) throw fetchError

  // تحميل الملف من Storage
  const { data: fileData, error: downloadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .download(record.file_path)

  if (downloadError) {
    await addLog(importId, 'error', `فشل تحميل الملف: ${downloadError.message}`)
    await updateStatus(importId, 'failed')
    throw downloadError
  }

  const text = await fileData.text()
  const lines = text.split('\n').filter((line) => line.trim().length > 0)

  if (lines.length < 2) {
    const result: FileValidationResult = {
      is_valid: false,
      row_count: 0,
      file_size: record.file_size,
      detected_columns: [],
      errors: [{
        row_number: 0,
        column: '',
        value: null,
        message_ar: 'الملف فارغ او لا يحتوي على بيانات كافية',
        message_en: 'File is empty or does not contain enough data',
        severity: 'error',
      }],
      warnings: [],
      preview_rows: [],
    }
    await updateStatus(importId, 'failed')
    return result
  }

  // كشف الفاصل (فاصلة او تاب)
  const delimiter = lines[0].includes('\t') ? '\t' : ','
  const headers = parseCSVLine(lines[0], delimiter)
  const rowCount = lines.length - 1

  // تحقق من الاعمدة
  const errors: ImportValidationError[] = []
  const warnings: ImportValidationError[] = []

  if (headers.length < 3) {
    errors.push({
      row_number: 0,
      column: '',
      value: null,
      message_ar: 'الملف يحتوي على اقل من 3 اعمدة',
      message_en: 'File has fewer than 3 columns',
      severity: 'error',
    })
  }

  // معاينة اول 10 صفوف
  const previewRows: Record<string, string>[] = []
  const maxPreview = Math.min(10, rowCount)
  for (let i = 1; i <= maxPreview; i++) {
    const values = parseCSVLine(lines[i], delimiter)
    const row: Record<string, string> = {}
    headers.forEach((h, idx) => {
      row[h] = values[idx] ?? ''
    })
    previewRows.push(row)
  }

  // التحقق من البيانات (عينة)
  for (let i = 1; i <= maxPreview; i++) {
    const values = parseCSVLine(lines[i], delimiter)
    if (values.length !== headers.length) {
      warnings.push({
        row_number: i,
        column: '',
        value: null,
        message_ar: `الصف ${i} يحتوي على عدد اعمدة مختلف (${values.length} بدلا من ${headers.length})`,
        message_en: `Row ${i} has different column count (${values.length} instead of ${headers.length})`,
        severity: 'warning',
      })
    }
  }

  const isValid = errors.length === 0

  // تحديث سجل الاستيراد
  await supabase
    .from('dataset_imports')
    .update({
      row_count: rowCount,
      validation_errors: errors.length > 0 ? toJsonbArray(errors) : null,
      status: isValid ? 'mapping' : 'failed',
    })
    .eq('id', importId)

  await addLog(importId, 'info', `اكتمل التحقق: ${rowCount} صف، ${headers.length} عمود، ${errors.length} خطأ، ${warnings.length} تحذير`)

  return {
    is_valid: isValid,
    row_count: rowCount,
    file_size: record.file_size,
    detected_columns: headers,
    errors,
    warnings,
    preview_rows: previewRows,
  }
}

// ============================================================================
// اقتراح ربط الاعمدة — Column Mapping Suggestion
// ============================================================================

/**
 * اقتراح ربط الاعمدة تلقائيا بناء على اسماء الاعمدة
 */
export async function suggestColumnMapping(importId: string): Promise<ColumnMapping> {
  const supabase = await createClient()

  // جلب الملف للحصول على اسماء الاعمدة
  const { data: record } = await supabase
    .from('dataset_imports')
    .select('file_path')
    .eq('id', importId)
    .single()

  if (!record) throw new Error('سجل الاستيراد غير موجود')

  const { data: fileData, error: downloadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .download(record.file_path)

  if (downloadError) throw downloadError

  const text = await fileData.text()
  const firstLine = text.split('\n')[0]
  const delimiter = firstLine.includes('\t') ? '\t' : ','
  const headers = parseCSVLine(firstLine, delimiter)

  const entries: ColumnMappingEntry[] = headers.map((header) => {
    const normalizedHeader = header.trim().toLowerCase()
    const suggestedField = COLUMN_SUGGESTION_MAP[normalizedHeader] ??
      COLUMN_SUGGESTION_MAP[header.trim()] ??
      'ignore'

    const isRequired = REQUIRED_TARGET_FIELDS.includes(suggestedField as TargetField)

    return {
      source_column: header.trim(),
      target_field: suggestedField as TargetField,
      data_type: inferDataType(suggestedField as TargetField),
      required: isRequired,
    }
  })

  await addLog(importId, 'info', `تم اقتراح ربط ${entries.filter((e) => e.target_field !== 'ignore').length} عمود من ${entries.length}`)

  return {
    entries,
    auto_suggested: true,
    manually_reviewed: false,
  }
}

// ============================================================================
// حفظ ربط الاعمدة — Save Column Mapping
// ============================================================================

/**
 * حفظ خريطة ربط الاعمدة
 */
export async function saveColumnMapping(
  importId: string,
  mapping: ColumnMapping
): Promise<void> {
  const supabase = await createClient()

  // التحقق من وجود الحقول المطلوبة
  const mappedTargets = mapping.entries
    .filter((e) => e.target_field !== 'ignore')
    .map((e) => e.target_field)

  const missingRequired = REQUIRED_TARGET_FIELDS.filter(
    (field) => !mappedTargets.includes(field)
  )

  if (missingRequired.length > 0) {
    throw new Error(
      `حقول مطلوبة غير مربوطة: ${missingRequired.join(', ')}`
    )
  }

  const { error } = await supabase
    .from('dataset_imports')
    .update({
      column_mappings: toJsonb(mapping),
      status: 'mapping' as ImportStatusType,
    })
    .eq('id', importId)

  if (error) throw error

  await addLog(importId, 'info', 'تم حفظ ربط الاعمدة')
}

// ============================================================================
// حفظ الاعدادات — Save Settings
// ============================================================================

/**
 * حفظ اعدادات الاستيراد (dedup_key, overwrite_mode, batch_size, ...)
 */
export async function saveImportSettings(
  importId: string,
  settings: ImportSettings
): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('dataset_imports')
    .update({ settings: toJsonb(settings) })
    .eq('id', importId)
  if (error) throw error
  await addLog(importId, 'info', 'تم حفظ اعدادات الاستيراد')
}

// ============================================================================
// بدء الاستيراد — Start Import
// ============================================================================

/**
 * بدء عملية الاستيراد بالدفعات
 *
 * يعالج الملف بدفعات (500 صف/دفعة) مع:
 * - تحقق صف بصف
 * - كشف التكرارات (داخل نفس الاستيراد + مقابل market_transactions)
 * - فحص عدم التكرار (idempotency) — اذا اكتمل استيراد بنفس المفتاح نعود مباشرة
 * - استئناف من اخر دفعة ناجحة عند اعادة المحاولة
 * - تتبع التقدم والربط بـ import_id
 * - تسجيل الاخطاء
 */
export async function startImport(importId: string): Promise<void> {
  const supabase = await createClient()

  // جلب سجل الاستيراد — نستخدم cast لانواع نضيفها في migration 005
  // (settings, last_successful_batch) غير موجودة في DatasetImport النموذجي
  const { data: recordData, error: fetchError } = await supabase
    .from('dataset_imports')
    .select('*')
    .eq('id', importId)
    .single()

  if (fetchError) throw fetchError
  const record = recordData as DatasetImport & {
    settings?: Record<string, unknown> | null
    last_successful_batch?: number | null
  }

  // فحص عدم التكرار (Idempotency): اذا كان هناك استيراد مكتمل
  // بنفس المفتاح، نتجاهل ولا نعيد المعالجة.
  if (record.idempotency_key) {
    const { data: existingCompleted } = await supabase
      .from('dataset_imports')
      .select('id, status')
      .eq('idempotency_key', record.idempotency_key)
      .eq('status', 'completed')
      .neq('id', importId)
      .limit(1)
      .maybeSingle()

    if (existingCompleted) {
      await addLog(
        importId,
        'info',
        `تم تجاهل الاستيراد — اكتمل استيراد سابق بنفس المفتاح (${existingCompleted.id})`
      )
      await supabase
        .from('dataset_imports')
        .update({
          status: 'completed' as ImportStatusType,
          completed_at: new Date().toISOString(),
        })
        .eq('id', importId)
      return
    }

    // اذا كان نفس السجل مكتمل بالفعل، نعود مباشرة
    if (record.status === 'completed') {
      await addLog(importId, 'info', 'الاستيراد مكتمل بالفعل — لا اعادة معالجة')
      return
    }
  }

  // التحقق من الحالة
  if (!['mapping', 'failed', 'importing'].includes(record.status)) {
    throw new Error(`لا يمكن بدء الاستيراد من الحالة: ${record.status}`)
  }

  // SUPABASE-SHAPE: column_mappings is a JSONB column typed as
  // `Record<string, unknown> | null`; narrow it back to our domain shape.
  const mapping = fromJsonb<ColumnMapping | null>(record.column_mappings)
  if (!mapping) {
    throw new Error('لم يتم تحديد ربط الاعمدة')
  }

  // SUPABASE-SHAPE: settings is a JSONB column added in migration 005 —
  // narrowed from the extended record type above.
  const settings = fromJsonb<Partial<ImportSettings>>(record.settings ?? {})
  const dedupKey: string[] =
    Array.isArray(settings.dedup_key) && settings.dedup_key.length > 0
      ? settings.dedup_key
      : ['transaction_date', 'price', 'area_sqm', 'neighborhood_name']
  const overwriteMode: 'skip' | 'overwrite' | 'append' =
    (settings.overwrite_mode as 'skip' | 'overwrite' | 'append') ?? 'skip'

  // تحديث الحالة
  await supabase
    .from('dataset_imports')
    .update({
      status: 'importing' as ImportStatusType,
      started_at: record.started_at ?? new Date().toISOString(),
    })
    .eq('id', importId)

  await addLog(importId, 'info', 'بدء عملية الاستيراد')

  try {
    // تحميل الملف
    const { data: fileData, error: downloadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(record.file_path)

    if (downloadError) throw downloadError

    const text = await fileData.text()
    const lines = text.split('\n').filter((line) => line.trim().length > 0)
    const delimiter = lines[0].includes('\t') ? '\t' : ','
    const headers = parseCSVLine(lines[0], delimiter)
    const dataLines = lines.slice(1)
    const totalRows = dataLines.length
    const batchSize = settings.batch_size ?? DEFAULT_BATCH_SIZE

    // استئناف من اخر دفعة ناجحة (retry resumption)
    const resumeFromBatch: number = record.last_successful_batch ?? 0
    let importedRows = record.imported_rows ?? 0
    let failedRows = record.failed_rows ?? 0
    let duplicateRows = record.duplicate_rows ?? 0

    if (resumeFromBatch > 0) {
      await addLog(
        importId,
        'info',
        `استئناف الاستيراد من الدفعة ${resumeFromBatch + 1}`
      )
    }

    // مجموعة مفاتيح المكررات لهذا الاستيراد (في الذاكرة)
    const seenDedupKeys = new Set<string>()

    // معالجة بالدفعات
    const totalBatches = Math.ceil(totalRows / batchSize)
    for (
      let batchIndex = resumeFromBatch;
      batchIndex < totalBatches;
      batchIndex++
    ) {
      const batchStart = batchIndex * batchSize
      const batchEnd = Math.min(batchStart + batchSize, totalRows)
      const batchLines = dataLines.slice(batchStart, batchEnd)
      const batchNumber = batchIndex + 1

      await addLog(
        importId,
        'info',
        `معالجة الدفعة ${batchNumber}/${totalBatches} (صفوف ${batchStart + 1}-${batchEnd})`
      )

      const rowsToInsert: Record<string, unknown>[] = []
      const rowDedupKeys: string[] = []

      for (let i = 0; i < batchLines.length; i++) {
        const rowNumber = batchStart + i + 2 // +2 لان 1-indexed والسطر الاول headers
        const values = parseCSVLine(batchLines[i], delimiter)
        const row: Record<string, string> = {}
        headers.forEach((h, idx) => {
          row[h] = values[idx] ?? ''
        })

        try {
          const transformed = transformRow(row, mapping)
          if (!transformed) {
            failedRows++
            continue
          }

          // التحقق من البيانات المطلوبة
          if (!transformed.transaction_date || !transformed.price || !transformed.area_sqm) {
            await addLog(importId, 'warn', `الصف ${rowNumber}: بيانات مطلوبة مفقودة`, rowNumber)
            failedRows++
            continue
          }

          // حقل price_per_sqm يُحسب تلقائيا في قاعدة البيانات
          // كعمود GENERATED ALWAYS (انظر migration 003_market_data.sql، سطر 17)
          // لذلك يجب حذفه من البيانات المُدرجة — لا يمكن تعيينه صراحة.
          delete transformed.price_per_sqm

          // اضافة بيانات المنظمة
          transformed.organization_id = record.organization_id
          transformed.source = 'import'
          transformed.import_id = importId

          // بناء مفتاح التكرار من اعمدة dedup_key المختارة
          const compositeKey = dedupKey
            .map((k) => String(transformed[k] ?? ''))
            .join('|')

          // (أ) تكرار داخلي في نفس الاستيراد
          if (seenDedupKeys.has(compositeKey)) {
            duplicateRows++
            continue
          }

          // (ب) تكرار مقابل صفوف market_transactions الموجودة لنفس المنظمة
          if (overwriteMode === 'skip') {
            let dupQuery = supabase
              .from('market_transactions')
              .select('id', { head: true, count: 'exact' })
              .eq('organization_id', record.organization_id)
            for (const col of dedupKey) {
              const v = transformed[col]
              if (v !== undefined && v !== null && v !== '') {
                dupQuery = dupQuery.eq(col, v as string | number)
              }
            }
            const { count: existingCount } = await dupQuery
            if ((existingCount ?? 0) > 0) {
              duplicateRows++
              continue
            }
          }

          seenDedupKeys.add(compositeKey)
          rowsToInsert.push(transformed)
          rowDedupKeys.push(compositeKey)
        } catch (rowError) {
          const message = rowError instanceof Error ? rowError.message : 'خطأ غير معروف'
          await addLog(importId, 'error', `الصف ${rowNumber}: ${message}`, rowNumber)
          failedRows++
        }
      }

      // ادخال الدفعة في قاعدة البيانات
      if (rowsToInsert.length > 0) {
        const { data: inserted, error: insertError } = await supabase
          .from('market_transactions')
          .insert(rowsToInsert)
          .select('id')

        if (insertError) {
          // محاولة ادخال صف بصف في حالة فشل الدفعة
          await addLog(
            importId,
            'warn',
            `فشل ادخال الدفعة كاملة، محاولة صف بصف: ${insertError.message}`
          )

          // لا نزيد importedRows مسبقا — فقط عند النجاح الفعلي للصف المفرد
          for (let j = 0; j < rowsToInsert.length; j++) {
            const singleRow = rowsToInsert[j]
            const { error: singleError } = await supabase
              .from('market_transactions')
              .insert(singleRow)

            if (singleError) {
              if (
                singleError.message.includes('duplicate') ||
                singleError.code === '23505'
              ) {
                duplicateRows++
                // ازالة المفتاح من seen لان الصف لم يُدرج
                seenDedupKeys.delete(rowDedupKeys[j])
              } else {
                failedRows++
                seenDedupKeys.delete(rowDedupKeys[j])
                await addLog(importId, 'error', `فشل ادخال صف: ${singleError.message}`)
              }
            } else {
              importedRows++
            }
          }
        } else {
          importedRows += inserted?.length ?? rowsToInsert.length
        }
      }

      // تحديث التقدم + تسجيل اخر دفعة ناجحة (للاستئناف)
      await supabase
        .from('dataset_imports')
        .update({
          imported_rows: importedRows,
          failed_rows: failedRows,
          duplicate_rows: duplicateRows,
          last_successful_batch: batchNumber,
        })
        .eq('id', importId)
    }

    // اكتمال الاستيراد
    await supabase
      .from('dataset_imports')
      .update({
        status: 'completed' as ImportStatusType,
        imported_rows: importedRows,
        failed_rows: failedRows,
        duplicate_rows: duplicateRows,
        completed_at: new Date().toISOString(),
      })
      .eq('id', importId)

    await addLog(
      importId,
      'info',
      `اكتمل الاستيراد: ${importedRows} ناجح، ${failedRows} فاشل، ${duplicateRows} مكرر`
    )

  } catch (error) {
    const message = error instanceof Error ? error.message : 'خطأ غير متوقع'
    await supabase
      .from('dataset_imports')
      .update({ status: 'failed' as ImportStatusType })
      .eq('id', importId)

    await addLog(importId, 'error', `فشل الاستيراد: ${message}`)
    throw error
  }
}

// ============================================================================
// التراجع — Rollback
// ============================================================================

/**
 * التراجع عن استيراد: حذف الصفوف المستوردة وتحديث الحالة
 */
export async function rollbackImport(importId: string): Promise<void> {
  const supabase = await createClient()

  const { data: record } = await supabase
    .from('dataset_imports')
    .select('organization_id')
    .eq('id', importId)
    .single()

  if (!record) throw new Error('سجل الاستيراد غير موجود')

  await addLog(importId, 'info', 'بدء عملية التراجع')

  // حذف الصفقات المستوردة بواسطة هذا الاستيراد بالضبط
  // (يعتمد على عمود import_id الذي يُعبأ اثناء الادخال — انظر migration 005)
  const { error: deleteError } = await supabase
    .from('market_transactions')
    .delete()
    .eq('organization_id', record.organization_id)
    .eq('import_id', importId)

  if (deleteError) {
    await addLog(importId, 'error', `فشل التراجع: ${deleteError.message}`)
    throw deleteError
  }

  await supabase
    .from('dataset_imports')
    .update({
      status: 'rolled_back' as ImportStatusType,
      imported_rows: 0,
    })
    .eq('id', importId)

  await addLog(importId, 'info', 'تم التراجع بنجاح')
}

// ============================================================================
// اعادة المحاولة — Retry
// ============================================================================

/**
 * اعادة محاولة استيراد فاشل
 */
export async function retryImport(importId: string): Promise<void> {
  const supabase = await createClient()

  const { data: record } = await supabase
    .from('dataset_imports')
    .select('status')
    .eq('id', importId)
    .single()

  if (!record) throw new Error('سجل الاستيراد غير موجود')

  if (!['failed', 'rolled_back'].includes(record.status)) {
    throw new Error(`لا يمكن اعادة المحاولة من الحالة: ${record.status}`)
  }

  await addLog(importId, 'info', 'بدء اعادة المحاولة')

  if (record.status === 'rolled_back') {
    // بعد التراجع، نبدأ من الصفر — الصفوف حُذفت
    await supabase
      .from('dataset_imports')
      .update({
        status: 'mapping' as ImportStatusType,
        imported_rows: 0,
        failed_rows: 0,
        duplicate_rows: 0,
        last_successful_batch: 0,
        started_at: null,
        completed_at: null,
      })
      .eq('id', importId)
  } else {
    // فشل — نستأنف من اخر دفعة ناجحة. لا نلمس العدادات ولا last_successful_batch.
    await supabase
      .from('dataset_imports')
      .update({
        status: 'mapping' as ImportStatusType,
        completed_at: null,
      })
      .eq('id', importId)
  }

  // بدء/استئناف الاستيراد
  await startImport(importId)
}

// ============================================================================
// حالة الاستيراد — Import Status
// ============================================================================

/**
 * الحصول على حالة وتقدم الاستيراد
 */
export async function getImportStatus(importId: string): Promise<ImportProgress> {
  const supabase = await createClient()

  const { data: record, error } = await supabase
    .from('dataset_imports')
    .select('*')
    .eq('id', importId)
    .single()

  if (error) throw error

  const totalRows = record.row_count ?? 0
  const processedRows = record.imported_rows + record.failed_rows + record.duplicate_rows
  const progressPct = totalRows > 0 ? Math.round((processedRows / totalRows) * 100) : 0

  // حساب الوقت المنقضي والمتبقي
  const startedAt = record.started_at ? new Date(record.started_at).getTime() : Date.now()
  const elapsedSeconds = Math.round((Date.now() - startedAt) / 1000)

  let estimatedRemaining: number | null = null
  if (progressPct > 0 && progressPct < 100) {
    const rate = processedRows / elapsedSeconds
    const remainingRows = totalRows - processedRows
    estimatedRemaining = rate > 0 ? Math.round(remainingRows / rate) : null
  }

  const batchSize = DEFAULT_BATCH_SIZE
  const currentBatch = Math.floor(processedRows / batchSize) + 1
  const totalBatches = Math.ceil(totalRows / batchSize)

  // اخر خطأ — قد لا يوجد اي سجل خطأ، نستخدم maybeSingle
  const { data: lastError } = await supabase
    .from('import_logs')
    .select('message')
    .eq('import_id', importId)
    .eq('level', 'error')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return {
    import_id: importId,
    status: record.status,
    total_rows: totalRows,
    processed_rows: processedRows,
    imported_rows: record.imported_rows,
    failed_rows: record.failed_rows,
    duplicate_rows: record.duplicate_rows,
    progress_pct: progressPct,
    elapsed_seconds: elapsedSeconds,
    estimated_remaining_seconds: estimatedRemaining,
    current_batch: currentBatch,
    total_batches: totalBatches,
    last_error: lastError?.message ?? null,
  }
}

// ============================================================================
// قائمة الاستيرادات — Import Listings
// ============================================================================

/**
 * الحصول على قائمة الاستيرادات لمنظمة
 */
export async function listImports(
  organizationId: string,
  filters?: FilterParams
): Promise<DatasetImport[]> {
  const supabase = await createClient()

  let query = supabase
    .from('dataset_imports')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (filters?.status) {
    query = query.eq('status', filters.status as ImportStatusType)
  }
  if (filters?.search) {
    query = query.ilike('file_name', `%${filters.search}%`)
  }

  const { data, error } = await query

  if (error) throw error
  return data ?? []
}

// ============================================================================
// سجلات الاستيراد — Import Logs
// ============================================================================

/**
 * الحصول على سجلات الاستيراد
 */
export async function getImportLogs(importId: string): Promise<ImportLogEntry[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('import_logs')
    .select('*')
    .eq('import_id', importId)
    .order('created_at', { ascending: false })
    .limit(500)

  if (error) throw error
  return data ?? []
}

// ============================================================================
// دوال مساعدة — Helpers
// ============================================================================

/**
 * تحديث حالة الاستيراد
 */
async function updateStatus(importId: string, status: ImportStatusType): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('dataset_imports')
    .update({ status })
    .eq('id', importId)

  if (error) throw error
}

/**
 * اضافة سجل لعملية الاستيراد
 */
async function addLog(
  importId: string,
  level: 'info' | 'warn' | 'error',
  message: string,
  rowNumber?: number
): Promise<void> {
  const supabase = await createClient()

  await supabase
    .from('import_logs')
    .insert({
      import_id: importId,
      level,
      message,
      row_number: rowNumber ?? null,
    })
}

/**
 * تحليل سطر CSV مع دعم الاقتباسات
 */
function parseCSVLine(line: string, delimiter: string = ','): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (char === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"'
        i++ // تخطي الاقتباس المزدوج
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }

  result.push(current.trim())
  return result
}

/**
 * تحويل صف CSV الى كائن بناء على خريطة الربط
 */
function transformRow(
  row: Record<string, string>,
  mapping: ColumnMapping
): Record<string, unknown> | null {
  const result: Record<string, unknown> = {}

  for (const entry of mapping.entries) {
    if (entry.target_field === 'ignore') continue

    const rawValue = row[entry.source_column]
    if (rawValue === undefined || rawValue === '') {
      if (entry.required && !entry.default_value) return null
      if (entry.default_value !== undefined) {
        result[entry.target_field] = entry.default_value
      }
      continue
    }

    // تحويل القيمة حسب نوع البيانات
    let value: unknown = rawValue

    if (entry.data_type === 'number') {
      const parsed = parseFloat(rawValue.replace(/[,٬]/g, ''))
      if (isNaN(parsed)) {
        if (entry.required) return null
        continue
      }
      value = parsed
    } else if (entry.data_type === 'date') {
      // دعم تنسيقات تاريخ متعددة
      const dateStr = rawValue.trim()
      const parsed = new Date(dateStr)
      if (isNaN(parsed.getTime())) {
        if (entry.required) return null
        continue
      }
      value = parsed.toISOString().split('T')[0]
    }

    // تطبيق التحويلات
    if (entry.transform) {
      value = applyTransform(value, entry.transform)
    }

    result[entry.target_field] = value
  }

  return result
}

/**
 * تطبيق تحويل على قيمة
 */
function applyTransform(
  value: unknown,
  transform: { type: string; params?: Record<string, string> }
): unknown {
  if (typeof value !== 'string') return value

  switch (transform.type) {
    case 'trim':
      return value.trim()
    case 'uppercase':
      return value.toUpperCase()
    case 'lowercase':
      return value.toLowerCase()
    case 'replace':
      if (transform.params?.from && transform.params?.to !== undefined) {
        return value.replace(new RegExp(transform.params.from, 'g'), transform.params.to)
      }
      return value
    default:
      return value
  }
}

/**
 * استنتاج نوع البيانات من الحقل المستهدف
 */
function inferDataType(field: TargetField): 'string' | 'number' | 'date' {
  switch (field) {
    case 'transaction_date':
      return 'date'
    case 'price':
    case 'area_sqm':
    case 'price_per_sqm':
    case 'latitude':
    case 'longitude':
      return 'number'
    default:
      return 'string'
  }
}

/**
 * تنسيق حجم الملف للعرض
 */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} كيلوبايت`
  return `${(bytes / (1024 * 1024)).toFixed(1)} ميجابايت`
}
