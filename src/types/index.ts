export interface VirtualAccount {
    bankName: string;
    accountNumber: string;
    accountName: string;
    provider?: string;
}

export interface Transaction {
    id: string;
    createdAt: string;
    amount: number;
    currency: string;
    type: string;
    status: string;
    reference: string;
    description?: string;
}

export interface UserAccount {
    bankName: string;
    accountNumber: string;
    accountName: string;
}

export interface Biller {
    id: string;
    name: string;
}

export interface Variation {
    id?: string;
    variation_code?: string;
    name: string;
    amount?: number;
    variation_amount?: string | number;
    description?: string;
}

export interface UserProfile {
    firstname: string;
    lastname: string;
    email: string;
    phone?: string;
    status: string;
    kycTier: number;
    kycVerificationStatus: string;
}

export interface ProfileResponse {
    profile: UserProfile;
    balance: number;
}

export interface Bank {
    code: string;
    name: string;
}

export interface Beneficiary {
    id: string;
    bankName: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    alias?: string;
}

export interface BalanceResponse {
    balance: number;
    currency: string;
}

export interface SanitizedTransactionResponse {
    id: string;
    status: string;
    reference: string;
    amount?: number;
    currency?: string;
    description?: string;
}
