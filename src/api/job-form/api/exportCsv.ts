import axiosInstance from "@/src/service/axios";
import { buildJobQueryParams, JobFilterParams } from "./getAll";
import { parseDownloadFilename, throwBlobExportError } from "./exportHelpers";

export type ExportJobsCsvParams = Omit<JobFilterParams, "page" | "limit">;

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
    return throwBlobExportError(error, "Failed to export CSV report");
  }
};
