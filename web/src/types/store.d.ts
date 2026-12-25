declare module '*/scripts/store.mjs' {
  export function updateStatus(id: string, newStatus: string, actor?: string): any;
  export function calculateHash(appData: any): string;
  export function getApplication(id: string): any;
  export function saveApplication(id: string, data: any): void;
  export function listApplications(): any[];
  export function getPipelineInbox(): any[];
}
