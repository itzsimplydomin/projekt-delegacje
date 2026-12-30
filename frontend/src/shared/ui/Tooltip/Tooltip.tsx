import { useId, useState, type ReactNode } from 'react';

import styles from './Tooltip.module.css';

interface TooltipProps {
  content: string;
  children: (props: { 'aria-describedby': string }) => ReactNode;
}

/**
 * Tooltip zgodny z WCAG 1.4.13: pojawia się przy hover i fokusie, zostaje widoczny po najechaniu
 * na sam dymek i można go zamknąć klawiszem Escape. Służy do uzupełnień, nie do kluczowych informacji.
 */
export function Tooltip({ content, children }: TooltipProps) {
  const id = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = (hovered || focused) && !dismissed;

  return (
    // Wrapper tylko nasłuchuje zdarzeń hover/focus bąbelkujących z fokusowalnego dziecka; sam nie jest kontrolką.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <span
      className={styles.wrapper}
      onMouseEnter={() => {
        setHovered(true);
        setDismissed(false);
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
      onFocus={() => {
        setFocused(true);
        setDismissed(false);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && visible) {
          setDismissed(true);
          event.stopPropagation();
        }
      }}
    >
      {children({ 'aria-describedby': id })}
      <span id={id} role="tooltip" className={styles.tooltip} data-visible={visible}>
        {content}
      </span>
    </span>
  );
}
