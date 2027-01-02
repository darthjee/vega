import { useMemo, useState } from 'react';
import ChannelNameController from './controllers/ChannelNameController.js';
import ChannelNameFormHelper from './helpers/ChannelNameFormHelper.jsx';

/**
 * Form asking for a channel name, used to create and to rename a channel.
 *
 * @param {object} props - Component props.
 * @param {string} props.idPrefix - Prefix of the input id.
 * @param {string} props.submitLabel - The submit button label.
 * @param {Function} props.request - Called with the trimmed name; resolves the channel.
 * @param {Function} props.onSuccess - Receives the saved channel.
 * @param {Function} [props.onNotFound] - Called on a `404`.
 * @param {string} [props.initialName] - The starting value.
 * @param {boolean} [props.clearOnSuccess] - Whether a success empties the input.
 * @returns {React.ReactElement} The form.
 */
export default function ChannelNameForm({
  idPrefix, submitLabel, request, onSuccess, onNotFound, initialName = '', clearOnSuccess = false,
}) {
  const [name, setName] = useState(initialName);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState([]);
  const controller = useMemo(() => new ChannelNameController({ setPending, setErrors }), []);
  const clear = clearOnSuccess ? () => setName('') : undefined;

  return ChannelNameFormHelper.render({
    name, pending, errors, idPrefix, submitLabel,
  }, {
    onChange: (event) => setName(event.target.value),
    onSubmit: (event) => {
      event.preventDefault();
      return controller.submit(name, request, { onSuccess, clear, onNotFound });
    },
  });
}
