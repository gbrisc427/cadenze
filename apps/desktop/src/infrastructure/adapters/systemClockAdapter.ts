import { formatLocalDateKey } from '@cadenze/shared';
import type { ClockPort } from '../../application/ports';

export class SystemClockAdapter implements ClockPort {
  now(): Date {
    return new Date();
  }

  todayDateKey(): string {
    return formatLocalDateKey(new Date());
  }
}
