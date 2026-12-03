'use client';

import {useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {Link, useRouter} from '@/i18n/navigation';
import PhoneNumberInputField from '@/components/Form/PhoneNumberInputField';
import {recoverMemberPassword} from '@/libs/auth';

export default function ForgotPasswordPage() {
  const t = useTranslations('Login');
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('saving');
    try {
      await recoverMemberPassword({phoneNumber, memberCode});
      router.replace('/');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="container space-y-4 px-4 py-4 sm:px-6 lg:px-8">
      <h1 className="font-semibold text-brand-neutral-900">{t('forgot-password')}</h1>
      <form onSubmit={submit}>
        <fieldset disabled={status === 'saving'} className="space-y-4">
          <p className="text-sm">{t('member-code-recovery')}</p>
          <PhoneNumberInputField label={t('phoneNumber')} isRequired value={phoneNumber} onChange={setPhoneNumber}/>
          <label className="block text-sm">
            {t('member-code')}
            <input
              required
              autoCapitalize="none"
              spellCheck={false}
              value={memberCode}
              onChange={event => setMemberCode(event.target.value)}
              className="mt-2 h-10 w-full rounded-xl bg-white px-3 shadow-md"
            />
          </label>
          {status === 'error' && <p role="alert" className="text-sm text-red-600">{t('reset-failed')}</p>}
          <button type="submit" disabled={status === 'saving' || !phoneNumber || !memberCode.trim()}
                  className="w-full rounded-xl bg-primary px-4 py-2.5 font-semibold text-white disabled:opacity-50">
            {t('reset-password')}
          </button>
        </fieldset>
      </form>
      <Link href="/auth/login" className="inline-block text-sm text-primary">{t('back-to-login')}</Link>
    </div>
  );
}
