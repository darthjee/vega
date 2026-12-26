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
 * Render why no resource can be picked: still loading, a loader failure or none at all.
 *
 * @param {{status: string, items: Array<object>, error: (string|null)}} options - The options.
 * @returns {React.ReactElement|null} The notice, or `null`.
 */
function renderNotice({ status, items, error }) {
  if (status === 'loading') {
    return <p className="text-muted">Loading resources…</p>;
  }

  if (status === 'failed') {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (status === 'loaded' && items.length === 0) {
    return <p className="text-muted">There are no resources of this type.</p>;
  }

  return null;
}

/**
 * Rendering helper for the token create form.
 */
const CreateTokenFormHelper = {
  /**
   * Render the form. Submit stays disabled until a resource is picked, and while pending.
   *
   * @param {{label: string, resourceType: string, resourceId: string, registry: Array<object>,
   *   options: object, pending: boolean, errors: Array<string>}} state - The form state.
   * @param {{onLabelChange: Function, onTypeChange: Function, onResourceChange: Function,
   *   onSubmit: Function}} handlers - The form handlers.
   * @returns {React.ReactElement} The form.
   */
  render(state, handlers) {
    const {
      label, resourceType, resourceId, registry, options, pending, errors,
    } = state;

    return (
      <form className="card card-body mb-3" onSubmit={handlers.onSubmit} noValidate>
        <h2 className="h5">New token</h2>
        {renderErrors(errors)}
        <label className="form-label" htmlFor="api-token-label">Label</label>
        <input
          id="api-token-label"
          className="form-control mb-2"
          value={label}
          onChange={handlers.onLabelChange}
        />
        <label className="form-label" htmlFor="api-token-type">Type</label>
        <select
          id="api-token-type"
          className="form-select mb-2"
          value={resourceType}
          onChange={handlers.onTypeChange}
        >
          <option value="">Select a type</option>
          {registry.map((entry) => (
            <option key={entry.type} value={entry.type}>{entry.displayName}</option>
          ))}
        </select>
        <label className="form-label" htmlFor="api-token-resource">Resource</label>
        <select
          id="api-token-resource"
          className="form-select mb-2"
          value={resourceId}
          disabled={options.items.length === 0}
          onChange={handlers.onResourceChange}
        >
          <option value="">Select a resource</option>
          {options.items.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
        {renderNotice(options)}
        <button
          type="submit"
          className="btn btn-primary align-self-start"
          disabled={pending || options.status !== 'loaded' || resourceId === ''}
        >
          Create token
        </button>
      </form>
    );
  },
};

export default CreateTokenFormHelper;
