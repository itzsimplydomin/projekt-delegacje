import { FileDown, Pencil, Trash2 } from 'lucide-react';

import { IconButton } from '@/shared/ui/Button/IconButton';

import styles from './DelegationActions.module.css';
import { type Delegacja } from './schemas';

interface DelegationActionsProps {
  delegation: Delegacja;
  pdfPending: boolean;
  onPdf: (delegation: Delegacja) => void;
  onEdit: (delegation: Delegacja) => void;
  onDelete: (delegation: Delegacja) => void;
}

/** Nazwy zawierają miejsce, żeby użytkownik czytnika odróżnił przyciski w kolejnych wierszach. */
export function DelegationActions({
  delegation,
  pdfPending,
  onPdf,
  onEdit,
  onDelete,
}: DelegationActionsProps) {
  const subject = delegation.miejsce;
  return (
    <div className={styles.actions}>
      <IconButton
        label={`Pobierz PDF: ${subject}`}
        icon={<FileDown />}
        disabled={pdfPending}
        aria-busy={pdfPending || undefined}
        onClick={() => {
          onPdf(delegation);
        }}
      />
      <IconButton
        label={`Edytuj: ${subject}`}
        icon={<Pencil />}
        onClick={() => {
          onEdit(delegation);
        }}
      />
      <IconButton
        label={`Usuń: ${subject}`}
        icon={<Trash2 />}
        onClick={() => {
          onDelete(delegation);
        }}
      />
    </div>
  );
}
