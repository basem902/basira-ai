"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function NeighborhoodFilters() {
  return (
    <div className="flex flex-col md:flex-row gap-4 mb-6">
      <div className="relative flex-1">
        <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="ابحث باسم الحي..." className="pl-9 pr-10 bg-background" />
      </div>
      <div className="flex items-center gap-2">
        <Select defaultValue="jeddah">
          <SelectTrigger className="w-full sm:w-[140px] bg-background">
            <SelectValue placeholder="المدينة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="jeddah">جدة</SelectItem>
            <SelectItem value="riyadh">الرياض</SelectItem>
            <SelectItem value="dammam">الدمام</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="all_phases">
          <SelectTrigger className="w-full sm:w-[180px] bg-background">
             <SelectValue placeholder="مرحلة السوق" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all_phases">جميع المراحل</SelectItem>
            <SelectItem value="growth">نمو متسارع</SelectItem>
            <SelectItem value="opportunity">فرصة مقبلة</SelectItem>
            <SelectItem value="correction">تصحيح</SelectItem>
            <SelectItem value="stable">مستقر</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="icon" className="bg-background">
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
