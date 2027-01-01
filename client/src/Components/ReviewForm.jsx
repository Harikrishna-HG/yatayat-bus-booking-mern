import { useState } from 'react';
import { toast } from 'react-toastify';
import { api } from '../api';
import { plural } from '../format';
import Field from './Field';
import Icon from './Icon';

const ReviewForm = ({ bookingId, onDone }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsBusy(true);
    try {
      await api(`/api/bookings/${bookingId}/review`, { method: 'POST', body: { rating, comment } });
      toast.success('Thank you for your review');
      onDone();
    } catch (error) {
      toast.error(error.message);
      setIsBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card no-print space-y-4 p-5 sm:p-6">
      <h2 className="text-lg">How was your trip?</h2>
      <fieldset>
        <legend className="sr-only">Rating</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="cursor-pointer rounded-lg p-2 text-2xl has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-link">
              <input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} required className="sr-only" />
              <span className="sr-only">{plural(value, 'star')}</span>
              <Icon name="star" className={value <= rating ? 'text-amber-500' : 'text-line'} />
            </label>
          ))}
        </div>
      </fieldset>
      <Field as="textarea" label="Anything to add? (optional)" rows={3} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
      <button type="submit" disabled={isBusy || rating === 0} className="btn-brand">Send review</button>
    </form>
  );
};

export default ReviewForm;
