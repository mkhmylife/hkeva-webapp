'use client';

import {useTranslations} from "next-intl";
import {useCallback, useMemo, useState} from "react";
import {CourseDto} from "@/types/courseDto";
import {enrollCourse} from "@/libs/course";
import {useRouter} from "@/i18n/navigation";
import {unstable_rethrow} from "next/navigation";
import {Dialog, DialogPanel} from "@headlessui/react";
import {ImageListType} from "react-images-uploading";
import moment from "moment";
import {Check} from "lucide-react";
import ProofPhotoUploader from "@/components/proof-photo-uploader";
import InputField from "@/components/Form/InputField";

type HolidayReason = 'exam' | 'school-activity' | 'travel' | 'other';

type IProps = {
  course: CourseDto;
  holidays: string[];
  isRenewal?: boolean;
  isDistrictTeam?: boolean;
  disabled?: boolean;
  fromCourseId?: string;
  debugDate?: string;
}

export default function CourseEnrollButton(props: IProps) {

  const t = useTranslations();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [isProofOpen, setIsProofOpen] = useState(false);
  const [activeDate, setActiveDate] = useState<string>();
  const [reasonsByDate, setReasonsByDate] = useState<Record<string, HolidayReason>>({});
  const [reasonTextByDate, setReasonTextByDate] = useState<Record<string, string>>({});
  const [proofsByDate, setProofsByDate] = useState<Record<string, ImageListType>>({});

  const requiresProof = !!(props.isRenewal && props.isDistrictTeam && props.holidays.length > 0);
  const currentDate = activeDate && props.holidays.includes(activeDate)
    ? activeDate
    : props.holidays[0];

  const reasonOptions = useMemo(() => [
    {value: 'exam', label: t('Enrollment.leave-type.exam')},
    {value: 'school-activity', label: t('Enrollment.leave-type.school-activity')},
    {value: 'travel', label: t('Enrollment.leave-type.travel')},
    {value: 'other', label: t('Enrollment.leave-type.other')},
  ] as {value: HolidayReason; label: string}[], [t]);

  const isDateComplete = useCallback((date: string) => {
    const reason = reasonsByDate[date];
    if (!reason) {
      return false;
    }
    if (reason === 'other' && !reasonTextByDate[date]?.trim()) {
      return false;
    }
    return !!proofsByDate[date]?.length;
  }, [reasonsByDate, reasonTextByDate, proofsByDate]);

  const validateProof = useCallback(() => {
    const incompleteDate = props.holidays.find(date => !isDateComplete(date));
    if (!incompleteDate) {
      return true;
    }
    setActiveDate(incompleteDate);
    const reason = reasonsByDate[incompleteDate];
    if (!reason) {
      alert(t('EnrollmentLeaveApplication.please-select-leave-type'));
    } else if (reason === 'other' && !reasonTextByDate[incompleteDate]?.trim()) {
      alert(t('EnrollmentLeaveApplication.please-enter-reason'));
    } else {
      alert(t('EnrollmentLeaveApplication.please-upload-proof'));
    }
    return false;
  }, [props.holidays, isDateComplete, reasonsByDate, reasonTextByDate, t]);

  const enroll = useCallback(async () => {
    if (requiresProof && !validateProof()) {
      setIsProofOpen(true);
      return;
    }
    setIsLoading(true);
    try {
      const result = await enrollCourse(props.course.id, props.holidays, props.isRenewal || false, {
        fromCourseId: props.fromCourseId ? Number(props.fromCourseId) : undefined,
        debugDate: props.debugDate,
        holidayProofs: requiresProof
          ? props.holidays.map(date => {
              const reason = reasonsByDate[date];
              return {
                date,
                reason,
                reasonText: reason === 'other' ? reasonTextByDate[date]?.trim() : undefined,
                photos: (proofsByDate[date] || []).map(({dataUrl}) => ({dataUrl})),
              };
            })
          : undefined,
      });
      if (result.blockedReason) {
        alert(result.blockedReason === 'district-team-original-class-only'
          ? t('Course.district-team-original-class-only')
          : t('Course.enrollment-blocked'));
        // The page re-checks the rules and redirects to where the reason is shown.
        router.refresh();
        return;
      }
      router.replace(`/profile/payments/checkout?courseId=${props.course.id}&invoiceId=${result.invoice.id}`);
    } catch (e) {
      unstable_rethrow(e);
      alert(t('Course.enrollment-failed'));
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [props.course.id, props.holidays, props.isRenewal, props.fromCourseId, props.debugDate, requiresProof, reasonsByDate, reasonTextByDate, proofsByDate, validateProof, router, t]);

  const onConfirm = useCallback(() => {
    if (requiresProof && !validateProof()) {
      setIsProofOpen(true);
      return;
    }
    enroll();
  }, [requiresProof, validateProof, enroll]);

  const currentReason = currentDate ? reasonsByDate[currentDate] : undefined;

  return (
    <>
      <button
        onClick={() => onConfirm()}
        disabled={props.disabled || isLoading}
        className="block text-center mt-4 w-full bg-brand-500 text-white font-semibold py-2.5 px-4 rounded-[12px] transition-colors"
      >
        {t('Course.confirm-and-pay')}
      </button>

      {requiresProof ? (
        <Dialog open={isProofOpen} as="div" className="relative z-10 focus:outline-none" onClose={() => setIsProofOpen(false)}>
          <div className="fixed inset-0 bg-black/50 z-10 w-screen overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <DialogPanel
                transition
                className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 duration-300 ease-out data-closed:transform-[scale(95%)] data-closed:opacity-0"
              >
                <p className="text-sm text-brand-neutral-500 mb-3">
                  {t('CourseRenew.holiday-proof-required')}
                </p>

                <div className="flex gap-2 mb-4">
                  {props.holidays.map((date) => {
                    const isActive = currentDate === date;
                    return (
                      <button
                        key={date}
                        onClick={() => setActiveDate(date)}
                        className={`${isActive ? 'bg-primary text-white' : 'bg-primary-100 text-brand-neutral-900'} flex-1 flex items-center justify-center gap-1 rounded-xl py-2 text-sm font-medium transition-colors`}
                      >
                        {moment(date).format('D/MM')}
                        {isDateComplete(date) ? <Check className="size-4" strokeWidth={2.5} /> : null}
                      </button>
                    );
                  })}
                </div>

                {currentDate ? (
                  <div className="space-y-3">
                    <div>
                      <p className="font-semibold text-sm mb-2">
                        {moment(currentDate).format('YYYY-MM-DD')}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {reasonOptions.map((option) => (
                          <a
                            key={option.value}
                            onClick={() => setReasonsByDate(prev => ({...prev, [currentDate]: option.value}))}
                            className={`${currentReason === option.value ? 'bg-primary text-white' : 'bg-white'} cursor-pointer transition-colors shadow-md rounded-xl py-2 block text-center font-medium`}
                          >
                            {option.label}
                          </a>
                        ))}
                      </div>
                    </div>

                    {currentReason === 'other' ? (
                      <InputField
                        textInputProps={{
                          value: reasonTextByDate[currentDate] || '',
                          onChange: (e) => setReasonTextByDate(prev => ({...prev, [currentDate]: e.target.value})),
                        }}
                      />
                    ) : null}

                    <ProofPhotoUploader
                      showTitle={false}
                      value={proofsByDate[currentDate] || []}
                      onChange={(images) => setProofsByDate(prev => ({...prev, [currentDate]: images}))}
                    />
                  </div>
                ) : null}

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setIsProofOpen(false)}
                    className="bg-primary-100 rounded-xl py-2 font-medium"
                  >
                    {t('Enrollment.back')}
                  </button>
                  <button
                    onClick={() => enroll()}
                    disabled={isLoading}
                    className={`${isLoading ? 'opacity-60' : ''} bg-brand-500 text-white rounded-xl py-2 font-medium`}
                  >
                    {t('Course.confirm-and-pay')}
                  </button>
                </div>
              </DialogPanel>
            </div>
          </div>
        </Dialog>
      ) : null}

      {isLoading ? (
        <div className="bg-white/50 fixed inset-0 flex justify-center items-center">
          <div className="flex justify-center py-16">
            <svg aria-hidden="true" className="w-8 h-8 text-gray-200 animate-spin fill-brand"
                 viewBox="0 0 100 101" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                fill="currentColor"/>
              <path
                d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                fill="currentFill"/>
            </svg>
          </div>
        </div>
      ) : null}
    </>
  )
}
