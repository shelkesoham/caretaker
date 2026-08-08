import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { act, render, screen } from '@testing-library/react';
import { useAction } from './useAsync';

describe('useAction', () => {
  it('invokes the latest closure, not the one from first render', async () => {
    const submitted: string[] = [];

    function Form() {
      const [value, setValue] = useState('');
      const action = useAction(async () => {
        submitted.push(value);
      });

      return (
        <div>
          <input aria-label="field" value={value} onChange={(e) => setValue(e.target.value)} />
          <button onClick={() => void action.run()}>submit</button>
        </div>
      );
    }

    render(<Form />);

    const input = screen.getByLabelText('field') as HTMLInputElement;
    const button = screen.getByText('submit');

    const setNativeValue = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )!.set!;

    await act(async () => {
      setNativeValue.call(input, '+917498810048');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      button.click();
    });

    expect(submitted).toEqual(['+917498810048']);
  });

  it('captures errors instead of throwing, and clears pending', async () => {
    let hook: ReturnType<typeof useAction<[], void>> | null = null;

    function Boom() {
      hook = useAction(async () => {
        throw new Error('backend said no');
      });
      return <span>{hook.pending ? 'pending' : 'idle'}</span>;
    }

    render(<Boom />);
    await act(async () => {
      await hook!.run();
    });

    expect(hook!.error?.message).toBe('backend said no');
    expect(hook!.pending).toBe(false);
  });

  it('returns the resolved value on success', async () => {
    let hook: ReturnType<typeof useAction<[], string>> | null = null;
    const spy = vi.fn(async () => 'ok');

    function Ok() {
      hook = useAction(spy);
      return null;
    }

    render(<Ok />);
    let result: string | undefined;
    await act(async () => {
      result = await hook!.run();
    });

    expect(result).toBe('ok');
    expect(hook!.error).toBeNull();
  });
});