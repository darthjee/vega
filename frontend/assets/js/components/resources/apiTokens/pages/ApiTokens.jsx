import useOwnerContext from '../../../common/ownerContext/hooks/useOwnerContext.js';
import useCan from '../../../common/ownerContext/hooks/useCan.js';
import { ACTIONS } from '../../../../utils/permissions/orgPermissions.js';
import resourceTypes from '../../../../utils/apiTokens/resourceTypes.js';
import useApiTokens from './hooks/useApiTokens.js';
import useScopeNames from './hooks/useScopeNames.js';
import ApiTokensHelper from './helpers/ApiTokensHelper.jsx';

/**
 * API token page (`#/api-tokens`, `#/orgs/:orgId/api-tokens`): lists, creates and revokes the
 * tokens of the active context's owner. A `404` shows the Not-found view and a `403` the
 * permission message.
 *
 * @param {object} props - Component props.
 * @param {Array<object>} [props.registry] - The resource type registry; injectable for specs.
 * @returns {React.ReactElement} The rendered page.
 */
export default function ApiTokens({ registry = resourceTypes }) {
  const { context, orgs } = useOwnerContext();
  const canManage = useCan(ACTIONS.MANAGE_API_TOKENS);
  const { state, handlers } = useApiTokens(context);
  const names = useScopeNames(context, state.tokens, registry);

  return ApiTokensHelper.render({
    ...state, context, orgs, canManage, registry, names,
  }, handlers);
}
