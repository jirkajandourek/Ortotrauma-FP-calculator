import React from 'react';
import { BookOpen, X } from 'lucide-react';
import {
  MEASUREMENT_METHODOLOGIES,
  MeasurementParameterId,
} from '../data/measurementMethodologies';
import { MeasurementSchematicSvg } from './MeasurementSchematicSvg';

interface ParameterMethodologyPanelProps {
  parameterId: MeasurementParameterId;
  onClose?: () => void;
}

export const ParameterMethodologyPanel: React.FC<ParameterMethodologyPanelProps> = ({
  parameterId,
  onClose,
}) => {
  const spec = MEASUREMENT_METHODOLOGIES[parameterId];

  return (
    <div className="p-3 rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-blue-border)] bg-[var(--ot-surface-card)] space-y-2.5 text-xs">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--ot-border-hairline)] pb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="w-3.5 h-3.5 text-[var(--ot-accent-blue)] shrink-0" />
          <div className="font-semibold text-[var(--ot-text-primary)] leading-tight">
            {spec.nameCs} ({spec.abbr})
            <span className="font-normal text-[var(--ot-text-muted)] ml-1.5">
              · Jednotka: {spec.unitCs}
            </span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--ot-text-muted)] hover:text-[var(--ot-text-primary)] cursor-pointer shrink-0 p-0.5"
            aria-label={`Zavřít metodiku ${spec.abbr}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-3 items-start">
        <div className="w-full max-w-[280px]">
          <MeasurementSchematicSvg parameterId={parameterId} />
        </div>

        <dl className="space-y-1.5 text-[11px] leading-relaxed">
          <div>
            <dt className="font-semibold text-[var(--ot-text-primary)] inline">
              Anatomické referenční body:{' '}
            </dt>
            <dd className="inline text-[var(--ot-text-secondary)]">{spec.landmarksCs}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[var(--ot-text-primary)] inline">
              Projekce / rovina řezu:{' '}
            </dt>
            <dd className="inline text-[var(--ot-text-secondary)]">{spec.projectionOrPlaneCs}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[var(--ot-text-primary)] inline">
              Referenční hodnota a rozsah:{' '}
            </dt>
            <dd className="inline text-[var(--ot-text-secondary)]">
              {spec.referenceValueCs} (validní vstupní rozsah: {spec.validRange.labelCs})
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[var(--ot-text-primary)] inline">Odborný zdroj: </dt>
            <dd className="inline text-[var(--ot-text-muted)]">{spec.sourceCitation}</dd>
          </div>
          <div className="pt-1 border-t border-[var(--ot-border-hairline)]">
            <dt className="font-semibold text-amber-800 dark:text-amber-300 inline">
              Omezení měření:{' '}
            </dt>
            <dd className="inline text-[var(--ot-text-muted)]">{spec.limitationsCs}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
};
