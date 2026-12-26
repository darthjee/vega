/**
 * Registry of the resource types an API token can be scoped to.
 *
 * @description Each consuming module adds one entry:
 * `{ type: string, displayName: string, loadResources(context): Promise<Array<{id: number,
 * name: string}>> }`, where `type` is the token's `resourceType` and `loadResources` resolves
 * the resources of the given owner context. No resource type exists yet, so it is empty and
 * the token page offers no create form.
 */
const resourceTypes = [];

export default resourceTypes;
