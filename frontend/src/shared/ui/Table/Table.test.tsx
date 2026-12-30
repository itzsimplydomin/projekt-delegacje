import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Table, Tbody, Td, Th, Thead, Tr } from './Table';

describe('Table', () => {
  it('udostępnia nazwę tabeli i przewijany region', () => {
    render(
      <Table caption="Lista delegacji">
        <Thead>
          <Tr>
            <Th>Miejsce</Th>
          </Tr>
        </Thead>
        <Tbody>
          <Tr>
            <Td>Gdańsk</Td>
          </Tr>
        </Tbody>
      </Table>,
    );
    expect(screen.getByRole('table', { name: 'Lista delegacji' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Lista delegacji' })).toHaveAttribute(
      'tabindex',
      '0',
    );
  });

  it('ustawia aria-sort i wywołuje onSort', async () => {
    const onSort = vi.fn();
    render(
      <Table caption="t">
        <Thead>
          <Tr>
            <Th sortDirection="asc" onSort={onSort}>
              Miejsce
            </Th>
            <Th sortDirection="none" onSort={onSort}>
              Początek
            </Th>
          </Tr>
        </Thead>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Miejsce' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    expect(screen.getByRole('columnheader', { name: 'Początek' })).toHaveAttribute(
      'aria-sort',
      'none',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Początek' }));
    expect(onSort).toHaveBeenCalledOnce();
  });
});
