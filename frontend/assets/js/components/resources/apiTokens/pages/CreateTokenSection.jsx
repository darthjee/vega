import CreateTokenForm from './CreateTokenForm.jsx';

/**
 * The creation area of the token page.
 *
 * @description Offered only to a role that may manage tokens, once the list has loaded, and
 * never while a secret is shown (so it cannot be overwritten). With no registered resource
 * type, an explanation replaces the form.
 * @param {object} props - Component props.
 * @param {boolean} props.visible - Whether creation is offered now.
 * @param {Array<object>} props.registry - The resource type registry.
 * @returns {React.ReactElement|null} The form, the explanation or `null`.
 */
export default function CreateTokenSection({ visible, ...formProps }) {
  if (!visible) {
    return null;
  }

  if (formProps.registry.length === 0) {
    return (
      <p className="alert alert-info">
        No resource can be given a token yet, so new tokens cannot be created.
      </p>
    );
  }

  return <CreateTokenForm {...formProps} />;
}
