/**
 * Retry an async operation with exponential backoff
 * @param operation The async operation to retry
 * @param maxRetries Maximum number of retry attempts
 * @param delayMs Initial delay between retries in milliseconds
 * @returns The result of the successful operation
 * @throws The last error if all retries fail
 */
export async function retryOperation<T>(
  operation: () => Promise<T>,
  maxRetries: number,
  delayMs: number = 1000,
): Promise<T> {
  let lastError: Error;

  for (let i = 0; i <= maxRetries; i++) {
    try {
      return operation();
    } catch (error) {
      lastError = error as Error;

      if (i < maxRetries) {
        console.log(
          `Operation failed (attempt ${i + 1}/${maxRetries + 1}), retrying in ${delayMs}ms...`,
        );
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        // Exponential backoff: increase delay for next attempt
        delayMs = Math.min(delayMs * 1.5, 5000);
      }
    }
  }

  throw lastError!;
}
