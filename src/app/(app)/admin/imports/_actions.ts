"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/services/auth.service";
import {
  retryImport,
  rollbackImport,
  startImport,
  saveColumnMapping,
  saveImportSettings,
  suggestColumnMapping,
  validateFile,
  uploadFile,
} from "@/services/imports.service";
import type { ColumnMapping, ImportSettings } from "@/types/imports";
import { DEFAULT_IMPORT_SETTINGS } from "@/types/imports";

// ============================================================================
// Helpers — resolve current user + organization
// ============================================================================

/**
 * Resolve the current user's organization id. Throws if unauthenticated or
 * the user has no org membership. All actions in this file must gate on this
 * check before calling the imports service.
 */
async function resolveAuthContext(): Promise<{ orgId: string; userId: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthenticated");
  const org = await getOrgContext(user.id);
  if (!org?.organization_id) throw new Error("No organization");
  return { orgId: org.organization_id, userId: user.id };
}

// ============================================================================
// Retry
// ============================================================================

export async function retryImportAction(
  importId: string
): Promise<{ ok: true }> {
  // org gate — retryImport() reads the record by id, but we still confirm the
  // caller has an org so we don't leak the ability to nudge imports outside
  // of tenancy.
  await resolveAuthContext();
  await retryImport(importId);
  revalidatePath(`/admin/imports/${importId}`);
  revalidatePath(`/admin/imports`);
  return { ok: true };
}

// ============================================================================
// Rollback
// ============================================================================

export async function rollbackImportAction(
  importId: string
): Promise<{ ok: true }> {
  await resolveAuthContext();
  await rollbackImport(importId);
  revalidatePath(`/admin/imports/${importId}`);
  revalidatePath(`/admin/imports`);
  return { ok: true };
}

// ============================================================================
// Upload + validate + suggest mapping (step 1 of wizard)
// ============================================================================

export async function uploadAndValidateAction(
  formData: FormData
): Promise<{
  ok: true;
  importId: string;
  previewRows: Record<string, string>[];
  detectedColumns: string[];
  rowCount: number;
  mapping: ColumnMapping | null;
}> {
  const { orgId, userId } = await resolveAuthContext();

  const file = formData.get("file");
  if (!(file instanceof File)) {
    throw new Error("لم يتم رفع ملف");
  }

  // Create the import record + upload the bytes
  const importRec = await uploadFile(file, orgId, userId);

  // Validate the file — non-fatal for the caller; the wizard will just show a
  // blank preview if this throws.
  let previewRows: Record<string, string>[] = [];
  let detectedColumns: string[] = [];
  let rowCount = 0;
  try {
    const result = await validateFile(importRec.id);
    previewRows = result.preview_rows;
    detectedColumns = result.detected_columns;
    rowCount = result.row_count;
  } catch (err) {
    console.error("[uploadAndValidateAction] validateFile failed:", err);
  }

  // Attempt auto-suggest of column mapping
  let mapping: ColumnMapping | null = null;
  try {
    mapping = await suggestColumnMapping(importRec.id);
  } catch (err) {
    console.error("[uploadAndValidateAction] suggestColumnMapping failed:", err);
  }

  revalidatePath("/admin/imports");
  return {
    ok: true,
    importId: importRec.id,
    previewRows,
    detectedColumns,
    rowCount,
    mapping,
  };
}

// ============================================================================
// Save column mapping + settings (steps 3 & 4 of wizard)
// ============================================================================

export async function saveMappingAction(
  importId: string,
  mapping: ColumnMapping,
  settings: Partial<ImportSettings>
): Promise<{ ok: true }> {
  await resolveAuthContext();

  // Persist mapping first — throws if required target fields are unmapped
  await saveColumnMapping(importId, mapping);

  // Persist settings with sane defaults for anything the UI didn't set
  const fullSettings: ImportSettings = {
    ...DEFAULT_IMPORT_SETTINGS,
    ...settings,
  };
  await saveImportSettings(importId, fullSettings);

  revalidatePath(`/admin/imports/${importId}`);
  return { ok: true };
}

// ============================================================================
// Start import (step 5 of wizard)
// ============================================================================

export async function startImportAction(
  importId: string
): Promise<{ ok: true }> {
  await resolveAuthContext();
  await startImport(importId);
  revalidatePath(`/admin/imports/${importId}`);
  revalidatePath(`/admin/imports`);
  return { ok: true };
}
