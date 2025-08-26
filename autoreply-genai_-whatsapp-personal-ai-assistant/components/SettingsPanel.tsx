
import React, { useState, useEffect } from 'react';
import { AutoReplySettings } from '../types';
import { CogIcon } from './icons';

interface SettingsPanelProps {
  initialSettings: AutoReplySettings;
  onSettingsChange: (settings: AutoReplySettings) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ initialSettings, onSettingsChange }) => {
  const [settings, setSettings] = useState<AutoReplySettings>(initialSettings);

  useEffect(() => {
    setSettings(initialSettings);
  }, [initialSettings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const { checked } = e.target as HTMLInputElement;
      setSettings(prev => ({ ...prev, [name]: checked }));
    } else if (name === 'doNotReplyTo' || name === 'urgencyKeywords') {
      // Assuming these are comma-separated strings for simplicity in UI
      setSettings(prev => ({ ...prev, rules: { ...prev.rules, [name]: value.split(',').map(s => s.trim()).filter(Boolean) } }));
    } else {
      setSettings(prev => ({ ...prev, [name]: value }));
    }
  };
  
  useEffect(() => {
    onSettingsChange(settings);
  }, [settings, onSettingsChange]);

  return (
    <div className="p-4 bg-white shadow-md rounded-lg">
      <h3 className="text-lg font-semibold mb-4 text-dark flex items-center">
        <CogIcon className="w-5 h-5 mr-2 text-primary" />
        Auto-Reply Settings
      </h3>
      
      <div className="space-y-4">
        <div>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              name="isEnabled"
              checked={settings.isEnabled}
              onChange={handleChange}
              className="form-checkbox h-5 w-5 text-primary rounded focus:ring-primary"
            />
            <span className="text-sm text-dark">Enable Auto-Reply</span>
          </label>
        </div>

        {settings.isEnabled && (
          <div>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                name="manualApproval"
                checked={settings.manualApproval}
                onChange={handleChange}
                className="form-checkbox h-5 w-5 text-primary rounded focus:ring-primary"
              />
              <span className="text-sm text-dark">Require Manual Approval for Replies</span>
            </label>
          </div>
        )}

        <div>
          <label htmlFor="fallbackResponse" className="block text-sm font-medium text-secondary mb-1">
            Fallback Response
          </label>
          <textarea
            id="fallbackResponse"
            name="fallbackResponse"
            value={settings.fallbackResponse}
            onChange={handleChange}
            rows={2}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary disabled:opacity-50"
            placeholder="e.g., I'll get back to you soon!"
          />
        </div>

        <div>
          <label htmlFor="doNotReplyTo" className="block text-sm font-medium text-secondary mb-1">
            Do Not Reply To (comma-separated names/numbers)
          </label>
          <input
            type="text"
            id="doNotReplyTo"
            name="doNotReplyTo"
            value={settings.rules.doNotReplyTo.join(', ')}
            onChange={handleChange}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
            placeholder="e.g., Mom, Boss, +1234567890"
          />
        </div>
        <div>
            <label htmlFor="urgencyKeywords" className="block text-sm font-medium text-secondary mb-1">
                Urgency Keywords (comma-separated, for highlighting)
            </label>
            <input
                type="text"
                id="urgencyKeywords"
                name="urgencyKeywords"
                value={settings.urgencyKeywords.join(', ')}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                placeholder="e.g., urgent, help, emergency, call me"
            />
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
    