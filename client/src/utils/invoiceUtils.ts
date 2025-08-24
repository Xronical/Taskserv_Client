export const getJobIdFromUrl = (): number | null => {
  const urlParams = new URLSearchParams(window.location.search);
  const jobIdStr = urlParams.get('jobId');
  if (jobIdStr) {
    const jobId = parseInt(jobIdStr);
    if (!isNaN(jobId)) {
      return jobId;
    }
  }
  return null;
};
