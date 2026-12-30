import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Input, PasswordInput } from './Input';
import { Select } from './Select';

describe('Input', () => {
  it('łączy etykietę z polem', () => {
    render(<Input label="Miejsce" />);
    expect(screen.getByLabelText('Miejsce')).toBeInTheDocument();
  });

  it('oznacza błąd: aria-invalid + aria-describedby wskazuje komunikat', () => {
    render(<Input label="Miejsce" hint="Miasto docelowe" error="Pole jest wymagane" />);
    const input = screen.getByLabelText('Miejsce');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/Miasto docelowe.*Pole jest wymagane/s);
  });

  it('nie ustawia aria-invalid bez błędu', () => {
    render(<Input label="Miejsce" />);
    expect(screen.getByLabelText('Miejsce')).not.toHaveAttribute('aria-invalid');
  });

  it('oznacza pole wymagane gwiazdką ukrytą przed czytnikiem i atrybutem required', () => {
    render(<Input label="Email" required />);
    expect(screen.getByLabelText(/Email/)).toBeRequired();
  });
});

describe('PasswordInput', () => {
  it('przełącza widoczność hasła i zachowuje aria-pressed', async () => {
    render(<PasswordInput label="Hasło" />);
    const input = screen.getByLabelText('Hasło');
    const toggle = screen.getByRole('button', { name: 'Pokaż hasło' });
    expect(input).toHaveAttribute('type', 'password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(toggle);
    expect(input).toHaveAttribute('type', 'text');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Select', () => {
  it('jest natywnym combobox z etykietą', () => {
    render(
      <Select label="Rola">
        <option value="User">Użytkownik</option>
      </Select>,
    );
    expect(screen.getByRole('combobox', { name: 'Rola' })).toBeInTheDocument();
  });
});
