/**
 * Utility class for handling sorting operations
 * Centralizes field mapping and sort logic
 */

export class SortUtils {
  /**
   * Map API sort fields to database column names
   * @param sortField - The API field name
   * @param fieldMapping - Mapping of API fields to DB columns
   * @returns Database column name
   */
  static mapSortField(
    sortField: string,
    fieldMapping: Record<string, string>,
  ): string {
    return fieldMapping[sortField] || sortField;
  }

  /**
   * Get user sort field mapping
   * @param sortField - The API sort field
   * @returns Database column name for user sorting
   */
  static getUserSortField(sortField: string): string {
    const userFieldMapping = {
      createdAt: 'created_at',
      totalBalance: 'total_balance',
      username: 'username',
      email: 'email',
      status: 'status',
    };

    return this.mapSortField(sortField, userFieldMapping);
  }

  /**
   * Validate sort field against allowed fields
   * @param sortField - The field to validate
   * @param allowedFields - Array of allowed field names
   * @returns True if valid, false otherwise
   */
  static isValidSortField(sortField: string, allowedFields: string[]): boolean {
    return allowedFields.includes(sortField);
  }

  /**
   * Get allowed user sort fields
   * @returns Array of allowed user sort field names
   */
  static getAllowedUserSortFields(): string[] {
    return ['username', 'email', 'status', 'createdAt', 'totalBalance'];
  }
}