declare module 'bcryptjs' {
  /**
   * Synchronously generates a salt.
   * @param rounds The number of rounds to process the data for. (default - 10)
   * @returns The generated salt string.
   */
  export function genSaltSync(rounds?: number): string;

  /**
   * Asynchronously generates a salt.
   * @param rounds The number of rounds to process the data for. (default - 10)
   * @param callback A callback function.
   */
  export function genSalt(rounds: number, callback: (error: Error | null, result: string) => void): void;
  export function genSalt(callback: (error: Error | null, result: string) => void): void;
  export function genSalt(rounds?: number): Promise<string>;

  /**
   * Synchronously generates a hash for the given string.
   * @param data The data to be encrypted.
   * @param salt The salt to be used to hash the password. If specified as a number then a salt will be generated with the specified number of rounds and used.
   * @returns The generated hash.
   */
  export function hashSync(data: string | Buffer, salt: string | number): string;

  /**
   * Asynchronously generates a hash for the given string.
   * @param data The data to be encrypted.
   * @param salt The salt to be used to hash the password. If specified as a number then a salt will be generated with the specified number of rounds and used.
   * @param callback A callback function.
   */
  export function hash(data: string | Buffer, salt: string | number, callback: (error: Error | null, result: string) => void): void;
  export function hash(data: string | Buffer, salt: string | number): Promise<string>;

  /**
   * Synchronously tests a string against a hash.
   * @param data The data to be compared.
   * @param encrypted The data to be compared to.
   * @returns True if the data matches the encrypted value, false otherwise.
   */
  export function compareSync(data: string | Buffer, encrypted: string): boolean;

  /**
   * Asynchronously compares the given data against the given hash.
   * @param data The data to be compared.
   * @param encrypted The data to be compared to.
   * @param callback A callback function.
   */
  export function compare(data: string | Buffer, encrypted: string, callback: (error: Error | null, result: boolean) => void): void;
  export function compare(data: string | Buffer, encrypted: string): Promise<boolean>;

  /**
   * Returns the number of rounds used to encrypt a given hash.
   * @param encrypted The hash to extract the number of rounds from.
   * @returns The number of rounds used to encrypt the hash.
   */
  export function getRounds(encrypted: string): number;

  /**
   * Gets the salt portion from a hash.
   * @param encrypted The hash to extract the salt from.
   * @returns The salt portion of the hash.
   */
  export function getSalt(encrypted: string): string;

  // Default export (common usage: import bcrypt from 'bcryptjs')
  const bcrypt: {
    genSaltSync(rounds?: number): string;
    genSalt(rounds: number, callback: (error: Error | null, result: string) => void): void;
    genSalt(callback: (error: Error | null, result: string) => void): void;
    genSalt(rounds?: number): Promise<string>;
    hashSync(data: string | Buffer, salt: string | number): string;
    hash(data: string | Buffer, salt: string | number, callback: (error: Error | null, result: string) => void): void;
    hash(data: string | Buffer, salt: string | number): Promise<string>;
    compareSync(data: string | Buffer, encrypted: string): boolean;
    compare(data: string | Buffer, encrypted: string, callback: (error: Error | null, result: boolean) => void): void;
    compare(data: string | Buffer, encrypted: string): Promise<boolean>;
    getRounds(encrypted: string): number;
    getSalt(encrypted: string): string;
  };

  export default bcrypt;
}