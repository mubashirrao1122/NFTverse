import { NextRequest, NextResponse } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import nacl from 'tweetnacl';

export async function POST(request: NextRequest) {
  try {
    const { publicKey, signature, message } = await request.json();

    if (!publicKey || !signature || !message) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Convert arrays back to Uint8Array
    const signatureUint8 = new Uint8Array(signature);
    const messageUint8 = new Uint8Array(message);

    // Verify the signature
    const publicKeyObj = new PublicKey(publicKey);
    const isValid = nacl.sign.detached.verify(
      messageUint8,
      signatureUint8,
      publicKeyObj.toBytes()
    );

    if (!isValid) {
      return NextResponse.json(
        { success: false, message: 'Invalid signature' },
        { status: 401 }
      );
    }

    // Generate a simple JWT-like token (in production, use proper JWT)
    const token = Buffer.from(JSON.stringify({
      publicKey,
      timestamp: Date.now(),
      // Add more user data as needed
    })).toString('base64');

    return NextResponse.json({
      success: true,
      token,
      message: 'Authentication successful',
    });
  } catch (error) {
    console.error('SIWS authentication error:', error);
    return NextResponse.json(
      { success: false, message: 'Authentication failed' },
      { status: 500 }
    );
  }
}
