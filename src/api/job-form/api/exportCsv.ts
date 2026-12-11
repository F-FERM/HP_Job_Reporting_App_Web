import axiosInstance from "@/src/service/axios";
import { AxiosError } from "axios";
import { buildJobQueryParams, JobFilterParams } from "./getAll";

export type ExportJobsCsvParams = Omit<JobFilterParams, "page" | "limit">;

const parseDownloadFilename = (disposition?: string): string | null => {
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

const defaultCsvFilename = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `jobs-report-${yyyy}-${mm}-${dd}.csv`;
};

export const ExportJobsCsvApi = async (
  params: ExportJobsCsvParams,
): Promise<{ blob: Blob; filename: string }> => {
  try {
    const query = buildJobQueryParams(params);
    const qs = query.toString();
    const response = await axiosInstance.get<Blob>(
      qs ? `/jobs/export/csv?${qs}` : "/jobs/export/csv",
      {
        responseType: "blob",
        timeout: 60000,
      },
    );

    const disposition = response.headers?.["content-disposition"] as
      | string
      | undefined;
    const filename = parseDownloadFilename(disposition) || defaultCsvFilename();

    return {
      blob: response.data,
      filename,
    };
  } catch (error) {
    if (error instanceof AxiosError) {
      const data = error.response?.data;
      if (data instanceof Blob) {
        try {
          const text = await data.text();
          const parsed = JSON.parse(text) as { error?: string; message?: string };
          throw new Error(
            parsed?.error || parsed?.message || "Failed to export CSV report",
          );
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
          "Failed to export CSV report",
      );
    }
    throw error;
  }
};
