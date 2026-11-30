import { useApi } from '../../lib/useApi';
import { Spinner } from '../ui';

/** Date input + free start times from the availability API (staff mode: no notice period). */
export default function SlotPicker({ serviceId, stylistId, date, onDate, time, onTime, ignoreId }) {
  const enabled = !!(serviceId && date);
  const { data, loading, error } = useApi('/availability', { service_id: serviceId, date, stylist_id: stylistId || undefined, ignore_appointment_id: ignoreId }, { enabled });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-3">
      <div>
        <label className="label">Date</label>
        <input type="date" className="input" min={today} value={date || ''} onChange={(e) => { onDate(e.target.value); onTime(null); }} required />
      </div>
      {enabled && (
        <div>
          <label className="label">Available times</label>
          {loading ? <Spinner className="py-4" /> : error ? <p className="text-sm text-red-600">{error}</p> : data?.slots.length === 0 ? (
            <p className="rounded-xl bg-cream p-3 text-sm text-charcoal-soft">No free times on this day.</p>
          ) : (
            <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
              {data?.slots.map((s) => (
                <button type="button" key={s.time} onClick={() => onTime(s.time)}
                  className={`rounded-lg py-2 text-sm ${time === s.time ? 'bg-charcoal text-cream' : 'bg-cream hover:bg-blush-soft'}`}>{s.time}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
