import { VAULT_FILE_TYPES, VAULT_TEXT_LIMIT } from "../../lib/company-vault";
import { saveVaultFile } from "./actions";
import styles from "../interns/portal.module.css";

type Revision = { id: string; current_version: string; title: string };

export function VaultFileForm({ doc }: { doc?: Revision }) {
  return <form className={styles.form} action={saveVaultFile}>
    {doc && <><input type="hidden" name="id" value={doc.id} /><input type="hidden" name="version" value={doc.current_version} /></>}
    <label>Document title<input name="title" defaultValue={doc?.title} maxLength={180} required /></label>
    <label>File (maximum 3 MB)<input name="file" type="file" accept={VAULT_FILE_TYPES} required /></label>
    <button className={styles.button}>{doc ? "Save new version" : "Upload file"}</button>
  </form>;
}

export function VaultReportForm({ doc, body }: { doc?: Revision; body?: string }) {
  return <form className={styles.form} action={saveVaultFile}>
    <input type="hidden" name="kind" value="report" />
    {doc && <><input type="hidden" name="id" value={doc.id} /><input type="hidden" name="version" value={doc.current_version} /></>}
    <label>Report title<input name="title" defaultValue={doc?.title} maxLength={180} required /></label>
    <label>Report<textarea name="body" rows={10} defaultValue={body} maxLength={VAULT_TEXT_LIMIT} required /></label>
    <button className={styles.button}>{doc ? "Save report version" : "Create report"}</button>
  </form>;
}

const feedback: Record<string, string> = {
  file_saved: "Version saved.",
  invalid_file: "Enter a title and choose a supported file under 3 MB, or enter report text.",
  file_changed: "The document or your access changed. Reopen the page before saving again.",
  file_error: "The file could not be saved. Try again.",
  request_error: "The approval request could not be sent. Try again.",
  invalid_label: "Enter a short name for this browser.",
  invalid_link: "This sign-in link is invalid or expired. Ask the owner for a new link.",
};

export function VaultFeedback({ result }: { result?: string }) {
  const message = result && Object.hasOwn(feedback, result) ? feedback[result] : null;
  return message ? <p className={styles.notice} role="status">{message}</p> : null;
}
