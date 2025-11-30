import CryptoJS from 'crypto-js';
import { config } from '@/config';

/**
 * Encrypt sensitive data using AES encryption
 */
export const encrypt = (text: string): string => {
  try {
    const ciphertext = CryptoJS.AES.encrypt(text, config.encryption.key).toString();
    return ciphertext;
  } catch (error) {
    throw new Error('Encryption failed');
  }
};

/**
 * Decrypt sensitive data
 */
export const decrypt = (ciphertext: string): string => {
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, config.encryption.key);
    const decryptedText = bytes.toString(CryptoJS.enc.Utf8);
    
    if (!decryptedText) {
      throw new Error('Decryption failed - invalid ciphertext');
    }
    
    return decryptedText;
  } catch (error) {
    throw new Error('Decryption failed');
  }
};

/**
 * Generate a random string for API keys, tokens, etc.
 */
export const generateRandomString = (length: number = 32): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Generate a secure hash for sensitive data
 */
export const generateSecureHash = (data: string): string => {
  return CryptoJS.SHA256(data).toString();
};

/**
 * Create HMAC signature for webhook verification
 */
export const createHmacSignature = (data: string, secret: string): string => {
  return CryptoJS.HmacSHA256(data, secret).toString();
};

/**
 * Verify HMAC signature
 */
export const verifyHmacSignature = (data: string, signature: string, secret: string): boolean => {
  const expectedSignature = createHmacSignature(data, secret);
  return CryptoJS.enc.Hex.stringify(CryptoJS.enc.Base64.parse(signature)) === expectedSignature;
};