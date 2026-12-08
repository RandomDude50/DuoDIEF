export default function Toasts({ toasts, onDismiss }) {
  return (
    <div className="toasts">
      {toasts.map(({ id, content, actions }) => (
        <div key={id} className="card toast">
          <div>{content}</div>
          {actions.length > 0 && (
            <div className="toast__actions">
              {actions.map(action => (
                <button
                  key={action.label}
                  className={action.primary ? 'btn btn--primary toast__btn toast__btn--primary' : 'btn btn--ghost toast__btn'}
                  onClick={() => { action.onClick?.(); onDismiss(id); }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
