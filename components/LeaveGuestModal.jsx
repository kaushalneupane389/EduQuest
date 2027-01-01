"use client";

import { LogOut, Save } from "lucide-react";
import Modal from "@/components/Modal";

/**
 * Warning shown when a guest taps Log out.
 * "Save my progress" is the main button; leaving without saving is quieter
 * and clearly labelled, because a guest who logs out loses everything.
 */
export default function LeaveGuestModal({ open, onClose, onSave, onLeave }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log out without saving?"
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-white guest-leave-btn" onClick={onLeave}>
            <LogOut size={17} /> Log out anyway
          </button>
          <button type="button" className="btn btn-primary btn-lg" onClick={onSave}>
            <Save size={18} /> Save my progress
          </button>
        </>
      }
    >
      <p className="modal-text">
        You are playing as a guest. If you log out now, your stars, coins and
        badges will be lost.
      </p>
      <p className="modal-text">
        Save your progress to keep them and play again another day.
      </p>
    </Modal>
  );
}
