import { toast as sonnerToast } from "sonner";

const DURATION = 3000;

// Same API the pages already use, backed by shadcn's Sonner toaster.
export const toast = {
  success: (message, options = {}) =>
    sonnerToast.success(message, { duration: DURATION, ...options }),
  danger: (message, options = {}) =>
    sonnerToast.error(message, { duration: DURATION, ...options }),
  info: (message, options = {}) =>
    sonnerToast.info(message, { duration: DURATION, ...options }),
  warning: (message, options = {}) =>
    sonnerToast.warning(message, { duration: DURATION, ...options }),
};
