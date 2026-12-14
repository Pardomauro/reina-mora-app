import { Transform } from 'class-transformer';

/** Convierte "true"/"false" de query params a boolean. */
export const ToBoolean = () =>
  Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  });
