import nacl from 'tweetnacl';
import { encodeBase64, decodeBase64, decodeUTF8, encodeUTF8 } from 'tweetnacl-util';

// tweetnacl-util v0.15.x API:
//   decodeUTF8(str: string) → Uint8Array  (string to bytes)
//   encodeUTF8(arr: Uint8Array) → string   (bytes to string)
//   encodeBase64(arr: Uint8Array) → string
//   decodeBase64(str: string) → Uint8Array

const PRIVATE_KEY_STORAGE = 'comms_private_key';

/**
 * Generate a new NaCl box keypair for E2E encryption.
 * Returns publicKey as base64 (to send to server), stores secretKey encrypted in localStorage.
 */
export function generateKeyPair(password: string): { publicKey: string } {
  const keyPair = nacl.box.keyPair();

  // Derive a symmetric key from password to protect the private key
  const passwordBytes = decodeUTF8(password);
  const passwordHash = nacl.hash(passwordBytes);
  const symmetricKey = passwordHash.slice(0, nacl.secretbox.keyLength);

  // Encrypt the private key with password-derived key
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const encryptedPrivateKey = nacl.secretbox(keyPair.secretKey, nonce, symmetricKey);

  // Store: nonce + encrypted private key, both in base64
  const stored = JSON.stringify({
    nonce: encodeBase64(nonce),
    encryptedKey: encodeBase64(encryptedPrivateKey)
  });
  localStorage.setItem(PRIVATE_KEY_STORAGE, stored);

  return { publicKey: encodeBase64(keyPair.publicKey) };
}

/**
 * Load and decrypt the private key using the user's password.
 */
export function loadPrivateKey(password: string): Uint8Array | null {
  const stored = localStorage.getItem(PRIVATE_KEY_STORAGE);
  if (!stored) return null;

  try {
    const { nonce, encryptedKey } = JSON.parse(stored);
    const passwordBytes = decodeUTF8(password);
    const passwordHash = nacl.hash(passwordBytes);
    const symmetricKey = passwordHash.slice(0, nacl.secretbox.keyLength);

    const decrypted = nacl.secretbox.open(
      decodeBase64(encryptedKey),
      decodeBase64(nonce),
      symmetricKey
    );
    return decrypted;
  } catch {
    return null;
  }
}

/**
 * Store a raw private key in-memory for the session.
 */
let sessionPrivateKey: Uint8Array | null = null;

export function setSessionPrivateKey(key: Uint8Array): void {
  sessionPrivateKey = key;
}

export function getSessionPrivateKey(): Uint8Array | null {
  return sessionPrivateKey;
}

export function clearSessionPrivateKey(): void {
  sessionPrivateKey = null;
}

/**
 * Encrypt a message for multiple recipients.
 * encryptedContent = JSON { [recipientId]: base64(ciphertext) }
 * Each recipient gets their own ciphertext encrypted with their public key.
 */
export function encryptMessage(
  plaintext: string,
  recipients: Array<{ id: string; publicKey: string }>,
  mySecretKey: Uint8Array
): { encryptedContent: string; nonce: string } {
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const messageBytes = decodeUTF8(plaintext);

  const encryptedMap: Record<string, string> = {};
  for (const recipient of recipients) {
    const recipientPubKey = decodeBase64(recipient.publicKey);
    const ciphertext = nacl.box(messageBytes, nonce, recipientPubKey, mySecretKey);
    encryptedMap[recipient.id] = encodeBase64(ciphertext);
  }

  return {
    encryptedContent: JSON.stringify(encryptedMap),
    nonce: encodeBase64(nonce)
  };
}

/**
 * Decrypt a message addressed to the current user.
 */
export function decryptMessage(
  encryptedContent: string,
  nonce: string,
  senderPublicKey: string,
  myUserId: string,
  mySecretKey: Uint8Array
): string | null {
  try {
    const encryptedMap: Record<string, string> = JSON.parse(encryptedContent);
    const myCiphertext = encryptedMap[myUserId];
    if (!myCiphertext) return null;

    const decrypted = nacl.box.open(
      decodeBase64(myCiphertext),
      decodeBase64(nonce),
      decodeBase64(senderPublicKey),
      mySecretKey
    );

    if (!decrypted) return null;
    return encodeUTF8(decrypted);
  } catch {
    return null;
  }
}

export function hasStoredKey(): boolean {
  return localStorage.getItem(PRIVATE_KEY_STORAGE) !== null;
}
