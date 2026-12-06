// client/src/components/Comments.jsx
// A comment thread. Without a taskId it shows comments on the event itself;
// with a taskId it shows comments on that task.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext.jsx';

export default function Comments({ clubId, eventId, taskId = null, isOfficer, heading }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const base = `/api/clubs/${clubId}/events/${eventId}/comments`;

  const load = useCallback(async () => {
    setComments(await api(taskId ? `${base}?taskId=${taskId}` : base));
  }, [base, taskId]);

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [load]);

  async function handlePost(e) {
    e.preventDefault();
    setError('');
    try {
      await api(base, { method: 'POST', body: { body: text, taskId } });
      setText('');
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await api(`${base}/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const content = (
    <>
      {error && <p className="error">{error}</p>}
      {comments.length === 0 ? (
        <p className="muted">No comments yet.</p>
      ) : (
        <ul className="list">
          {comments.map((comment) => (
            <li key={comment.id}>
              <div>
                <strong>{comment.author_name}</strong>{' '}
                <span className="muted">{new Date(comment.created_at).toLocaleString()}</span>
                {/* pre-wrap keeps line breaks; React escapes the text, so it is safe to show. */}
                <div style={{ whiteSpace: 'pre-wrap' }}>{comment.body}</div>
              </div>
              {(isOfficer || comment.author_id === user.id) && (
                <button className="danger" onClick={() => handleDelete(comment.id)}>
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handlePost}>
        <textarea
          rows="2"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a comment..."
          required
        />
        <button type="submit">Post comment</button>
      </form>
    </>
  );

  return heading ? (
    <section className="card">
      <h2>{heading}</h2>
      {content}
    </section>
  ) : (
    <div className="task-comments">{content}</div>
  );
}

// A "Comments" button that opens a task's thread only when clicked, so the
// page doesn't load every task's comments up front.
export function TaskComments(props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="link-button"
        style={{ color: '#2680c2', marginLeft: 0 }}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide comments' : 'Comments'}
      </button>
      {open && <Comments {...props} />}
    </>
  );
}