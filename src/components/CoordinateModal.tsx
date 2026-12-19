import { Button, InputNumber, Modal, Space } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export interface CoordinateModalProps {
  open: boolean;
  onCancel: () => void;
  onSubmit: (x: number, y: number) => void;
}

/**
 * Reachable from "Go To Location" (keyboard shortcut L on desktop, the
 * bottom-bar menu on phones). Replaces window.prompt(), which Android
 * WebView shells often do not show at all without a custom WebChromeClient.
 */
export function CoordinateModal({ open, onCancel, onSubmit }: CoordinateModalProps) {
  const { t } = useTranslation();
  const [x, setX] = useState<number | null>(null);
  const [y, setY] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setX(null);
      setY(null);
    }
  }, [open]);

  const canSubmit = x !== null && y !== null && Number.isFinite(x) && Number.isFinite(y);

  return (
    <Modal
      open={open}
      title={t('go_to_location_title')}
      onCancel={onCancel}
      centered
      footer={
        <Space>
          <Button onClick={onCancel}>{t('cancel')}</Button>
          <Button
            type="primary"
            disabled={!canSubmit}
            onClick={() => {
              if (x !== null && y !== null) {
                onSubmit(x, y);
              }
            }}
          >
            {t('ok')}
          </Button>
        </Space>
      }
    >
      <Space orientation="vertical" style={{ width: '100%' }}>
        <div>
          <div style={{ marginBottom: 4 }}>{t('x_coordinate')}</div>
          <InputNumber
            style={{ width: '100%' }}
            min={0}
            precision={0}
            value={x}
            onChange={(value) => setX(typeof value === 'number' ? value : null)}
            placeholder="X"
          />
        </div>
        <div>
          <div style={{ marginBottom: 4 }}>{t('y_coordinate')}</div>
          <InputNumber
            style={{ width: '100%' }}
            min={0}
            precision={0}
            value={y}
            onChange={(value) => setY(typeof value === 'number' ? value : null)}
            placeholder="Y"
          />
        </div>
      </Space>
    </Modal>
  );
}
