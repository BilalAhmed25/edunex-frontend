import React from "react";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";

const AUTO_NOTIFICATIONS = [
    {
        event: "Student Admission & Portal Guide",
        trigger: "When a student is admitted or portal credentials are sent",
        recipient: "Parent or Student",
        recipientTooltip: "Sent to the Parent's email & phone first. Falls back to the Student's email/phone if the parent's contact is not provided.",
        email: true,
        sms: true,
    },
    {
        event: "Staff Onboarding",
        trigger: "When a new staff member account is created",
        recipient: "Staff Member",
        email: true,
        sms: true,
    },
    {
        event: "Fee Voucher Generated",
        trigger: "When a new fee invoice / voucher is issued",
        recipient: "Student or Parent",
        recipientTooltip: "Sent to the Student's email & phone first. Falls back to the Parent's phone if the student's phone is not provided.",
        email: true,
        sms: true,
    },
    {
        event: "Student Attendance Alert",
        trigger: "When student attendance is marked & saved",
        recipient: "Parent",
        email: false,
        sms: true,
    },
    {
        event: "New Assignment Published",
        trigger: "When a teacher posts a published assignment",
        recipient: "Class & Section Students",
        email: true,
        sms: true,
    },
    {
        event: "New Assessment Published",
        trigger: "When a teacher posts a published assessment",
        recipient: "Class & Section Students",
        email: true,
        sms: true,
    },
    {
        event: "Grades Published",
        trigger: "When assignment marks are published to a student",
        recipient: "Student",
        email: true,
        sms: true,
    },
    {
        event: "Salary Disbursement",
        trigger: "When staff payroll is disbursed (single or bulk)",
        recipient: "Staff Member",
        email: true,
        sms: true,
    },
    {
        event: "Password Reset / Change OTP",
        trigger: "When a user requests a password reset or change code",
        recipient: "Registered Email",
        email: true,
        sms: false,
        note: "OTP is Email-only",
    },
];

const ChannelStatus = ({ enabled }) =>
    enabled ? (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Icon icon="ph:check-circle-fill" className="w-4 h-4" />
            <span>Yes</span>
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
            <Icon icon="ph:minus-circle" className="w-4 h-4" />
            <span>No</span>
        </span>
    );

const AutoNotificationsModal = ({ activeModal, onClose }) => {
    return (
        <Modal
            title="Automated System Notifications"
            activeModal={activeModal}
            onClose={onClose}
            className="max-w-5xl"
        >
            <div className="space-y-4">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <Icon icon="ph:info-duotone" className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                    <span>
                        These notifications are triggered <strong>automatically</strong> by the backend.{" "}
                        <strong>Emails</strong> are sent immediately, while <strong>SMS</strong> alerts are queued as{" "}
                        <strong>Pending</strong> for the mobile SMS gateway app (except security OTPs, which are Email-only).
                    </span>
                </div>

                <div className="border border-slate-200/80 dark:border-slate-700/80 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300">
                                <tr>
                                    <th className="px-3.5 py-2.5 font-semibold">Notification &amp; Trigger</th>
                                    <th className="px-3.5 py-2.5 font-semibold">Recipient</th>
                                    <th className="px-3.5 py-2.5 font-semibold text-center w-24">Email</th>
                                    <th className="px-3.5 py-2.5 font-semibold text-center w-24">SMS</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {AUTO_NOTIFICATIONS.map((item) => (
                                    <tr key={item.event} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                        <td className="px-3.5 py-2.5">
                                            <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm leading-snug">
                                                {item.event}
                                            </div>
                                            <div className="text-[13px] text-slate-500 dark:text-slate-400 leading-snug">
                                                {item.trigger}
                                            </div>
                                        </td>
                                        <td className="px-3.5 py-2 text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">
                                            {item.recipientTooltip ? (
                                                <Tooltip content={item.recipientTooltip} placement="top" theme="dark">
                                                    <span
                                                        tabIndex={0}
                                                        className="inline-flex items-center gap-1 cursor-help border-b border-dashed border-slate-400/70 focus:outline-none"
                                                    >
                                                        <span>{item.recipient}</span>
                                                        <Icon icon="ph:info-bold" className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                                                    </span>
                                                </Tooltip>
                                            ) : (
                                                item.recipient
                                            )}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-center">
                                            <ChannelStatus enabled={item.email} />
                                        </td>
                                        <td className="px-3.5 py-2.5 text-center">
                                            <ChannelStatus enabled={item.sms} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default AutoNotificationsModal;
