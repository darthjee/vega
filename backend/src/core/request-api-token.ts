/**
 * The scope of the API token that authenticated a request (`request.apiToken`), set only by
 * `ApiTokenGuard`.
 */
export interface RequestApiToken {
  id: number;
  resourceType: string;
  resourceId: number;
}
