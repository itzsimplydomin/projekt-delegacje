import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';
import { IconButton } from './IconButton';

describe('Button', () => {
  it('domyślnie jest type="button" (nie wysyła formularza przypadkiem)', () => {
    render(<Button>Zapisz</Button>);
    expect(screen.getByRole('button', { name: 'Zapisz' })).toHaveAttribute('type', 'button');
  });

  it('w stanie loading jest zablokowany i nie wywołuje onClick (ochrona przed podwójnym wysłaniem)', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Zapisz
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Zapisz' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('wywołuje onClick, gdy aktywny', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Dalej</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Dalej' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('IconButton', () => {
  it('ma nazwę dostępną z propsa label', () => {
    render(<IconButton label="Usuń delegację" icon={<svg />} />);
    expect(screen.getByRole('button', { name: 'Usuń delegację' })).toBeInTheDocument();
  });
});
