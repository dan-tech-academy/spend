import { useEffect, useRef, useState } from 'react';
import { Text, type TextProps } from 'react-native';

type Props = TextProps & { value: number; format: (n: number) => string };

/** Counts from the previous value to the new one. */
export function AnimatedNumber({ value, format, ...rest }: Props) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const began = Date.now();
    let frame = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - began) / 480);
      const next = Math.round(start + (value - start) * (1 - Math.pow(1 - p, 4)));
      from.current = next;
      setShown(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <Text {...rest} numberOfLines={1} adjustsFontSizeToFit>
      {format(shown)}
    </Text>
  );
}
