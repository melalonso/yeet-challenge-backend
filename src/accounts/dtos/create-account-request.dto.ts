/**
 * DTO for creating a new account
 */

export interface CreateAccountRequestDto {
  accountName: string;
  accountType: string;
  currency: string;
}
