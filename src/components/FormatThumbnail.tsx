'use client';

import React from 'react';
import CVPreviewSheet from '@/components/CVPreviewSheet';
import { BLANK_STUDENT_CV } from '@/lib/sampleData';
import { CustomFormatConfig, TemplateId } from '@/types/cv';

/** Static fictional content, rendered using the same layout component as the editor. */
export default function FormatThumbnail({ template, format, large = false }: { template: TemplateId; format?: CustomFormatConfig; large?: boolean }) {
  const cv = { ...BLANK_STUDENT_CV, template, ...(format ? { customFormat: format } : {}) };
  const scale = large ? 0.4 : 0.19;
  return <div aria-hidden="true" className="flex justify-center rounded-xl bg-slate-100 py-3 overflow-hidden">
    <div style={{width: 794 * scale, height: 1122 * scale, overflow: 'hidden', position: 'relative'}} className="bg-white shadow-sm">
      <div style={{width: 794, transform: `scale(${scale})`, transformOrigin: 'top left', pointerEvents: 'none'}}>
        <CVPreviewSheet cv={cv} thumbnail />
      </div>
    </div>
  </div>;
}
