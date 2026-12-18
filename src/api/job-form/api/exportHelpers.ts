import { AxiosError } from "axios";

export const parseDownloadFilename = (disposition?: string): string | null => {
  if (!disposition) return null;

  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }

  const asciiMatch = disposition.match(/filename="?([^";]+)"?/i);
  return asciiMatch?.[1]?.trim() || null;
};

export const throwBlobExportError = async (
  error: unknown,
  fallbackMessage: string,
): Promise<never> => {
  if (error instanceof AxiosError) {
    const data = error.response?.data;
    if (data instanceof Blob) {
      try {
        const text = await data.text();
        const parsed = JSON.parse(text) as { error?: string; message?: string };
        throw new Error(parsed?.error || parsed?.message || fallbackMessage);
      } catch (parseErr) {
        if (parseErr instanceof Error && !(parseErr instanceof SyntaxError)) {
          throw parseErr;
        }
      }
    }
    throw new Error(
      (data as { error?: string; message?: string } | undefined)?.error ||
        (data as { message?: string } | undefined)?.message ||
        error.message ||
        fallbackMessage,
    );
  }
  throw error;
};

export const triggerBlobDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
