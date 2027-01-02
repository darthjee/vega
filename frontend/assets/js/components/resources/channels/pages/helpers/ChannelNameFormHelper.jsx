/**
 * Render the error messages of the form, if any.
 *
 * @param {Array<string>} errors - The messages.
 * @returns {React.ReactElement|null} The alert, or `null`.
 */
function renderErrors(errors) {
  if (errors.length === 0) {
    return null;
  }

  return (
    <div className="alert alert-danger" role="alert">
      {errors.map((message) => <div key={message}>{message}</div>)}
    </div>
  );
}

/**
 * Rendering helper for the channel name form.
 */
const ChannelNameFormHelper = {
  /**
   * Render the form. Submit stays disabled while pending. The input carries no `maxLength`, which
   * would count UTF-16 units instead of code points.
   *
   * @param {{name: string, pending: boolean, errors: Array<string>, idPrefix: string,
   *   submitLabel: string}} state - The form state.
   * @param {{onChange: Function, onSubmit: Function}} handlers - The form handlers.
   * @returns {React.ReactElement} The form.
   */
  render({
    name, pending, errors, idPrefix, submitLabel,
  }, handlers) {
    const inputId = `${idPrefix}-name`;

    return (
      <form className="mb-3" onSubmit={handlers.onSubmit} noValidate>
        {renderErrors(errors)}
        <label className="form-label" htmlFor={inputId}>Name</label>
        <div className="input-group">
          <input
            id={inputId}
            className="form-control"
            value={name}
            onChange={handlers.onChange}
          />
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {submitLabel}
          </button>
        </div>
      </form>
    );
  },
};

export default ChannelNameFormHelper;
