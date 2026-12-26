import { useMemo, useState } from 'react';
import CreateTokenController from './controllers/CreateTokenController.js';
import useResourceOptions from './hooks/useResourceOptions.js';
import CreateTokenFormHelper from './helpers/CreateTokenFormHelper.jsx';

const EMPTY_FIELDS = Object.freeze({ label: '', resourceType: '', resourceId: '' });

/**
 * Form creating a token scoped to a resource of a registered type.
 *
 * @param {object} props - Component props.
 * @param {object} props.context - The active owner context.
 * @param {Array<object>} props.registry - The resource type registry.
 * @param {Function} props.onCreated - Receives the created token.
 * @param {Function} props.onNotFound - Called on a `404`.
 * @param {Function} props.onForbidden - Called on a `403`.
 * @returns {React.ReactElement} The form.
 */
export default function CreateTokenForm({
  context, registry, onCreated, onNotFound, onForbidden,
}) {
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState([]);
  const entry = registry.find((candidate) => candidate.type === fields.resourceType);
  const options = useResourceOptions(context, entry);
  const controller = useMemo(() => new CreateTokenController({
    setPending,
    setErrors,
    clear: () => setFields(EMPTY_FIELDS),
    onCreated,
    onNotFound,
    onForbidden,
  }), [onCreated, onNotFound, onForbidden]);
  const change = (patch) => setFields((current) => ({ ...current, ...patch }));

  return CreateTokenFormHelper.render({
    ...fields, registry, options, pending, errors,
  }, {
    onLabelChange: (event) => change({ label: event.target.value }),
    onTypeChange: (event) => change({ resourceType: event.target.value, resourceId: '' }),
    onResourceChange: (event) => change({ resourceId: event.target.value }),
    onSubmit: (event) => {
      event.preventDefault();
      return controller.submit(context, fields);
    },
  });
}
