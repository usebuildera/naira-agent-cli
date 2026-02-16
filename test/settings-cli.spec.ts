import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPost, mockGet, mockRuntime } = vi.hoisted(() => ({
  mockPost: vi.fn(),
  mockGet: vi.fn(),
  mockRuntime: {
    log: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
    warn: vi.fn(),
  },
}));

vi.mock('../src/utils/api', () => ({
  __esModule: true,
  default: {
    post: mockPost,
    get: mockGet,
  },
}));

vi.mock('../src/runtime', () => ({
  __esModule: true,
  defaultRuntime: mockRuntime,
}));

import { SettingsCommand } from '../src/cli/settings-cli';

describe('SettingsCommand OTP mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enables OTP successfully', async () => {
    mockPost.mockResolvedValueOnce({ data: { enabled: true } });

    await (SettingsCommand as any).enableOtp();

    expect(mockPost).toHaveBeenCalledWith('/naira/settings/otp/enable');
    expect(mockRuntime.success).toHaveBeenCalledWith('Email confirmation OTP enabled for transactions.');
  });

  it('disables OTP successfully', async () => {
    mockPost.mockResolvedValueOnce({ data: { enabled: false } });

    await (SettingsCommand as any).disableOtp();

    expect(mockPost).toHaveBeenCalledWith('/naira/settings/otp/disable');
    expect(mockRuntime.log).toHaveBeenCalledWith('Email confirmation OTP disabled. Transactions will execute immediately.');
  });

  it('shows OTP status', async () => {
    mockGet.mockResolvedValueOnce({ data: { enabled: true } });

    await (SettingsCommand as any).otpStatus();

    expect(mockGet).toHaveBeenCalledWith('/naira/settings/otp/status');
    expect(mockRuntime.log).toHaveBeenCalledWith('Email confirmation OTP: enabled');
  });
});
