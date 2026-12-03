import { usePetHub } from '../context/PetHubContext';

export default function Toast() {
  const { toastState } = usePetHub();
  return (
    <div className={`toast${toastState.visible ? ' show' : ''}`} id="toast">
      {toastState.message}
    </div>
  );
}
