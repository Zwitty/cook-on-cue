// Global test setup
// Extend happy-dom with any missing globals or mocks needed across all tests

import "@testing-library/jest-dom";

// Ensure Notification is available as a mock-able global.
// happy-dom doesn't include it, so we provide a minimal stub here.
// Individual tests override this with vi.stubGlobal / vi.spyOn as needed.
if (!("Notification" in globalThis)) {
  // @ts-expect-error – minimal stub so import-time checks don't throw
  globalThis.Notification = class {
    static permission: NotificationPermission = "default";
    static requestPermission = async (): Promise<NotificationPermission> => "default";
    constructor(_title: string, _options?: NotificationOptions) {}
    close() {}
  };
}
