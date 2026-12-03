import InnerLayout from '../components/InnerLayout';
import CocoaScratchPanel from '../components/CocoaScratchPanel';

export default function CocoaPage() {
  return (
    <InnerLayout activeNav="care" pageClass="cocoa-page scratch-check-page">
      <div className="wrap">
        <CocoaScratchPanel />
      </div>
    </InnerLayout>
  );
}