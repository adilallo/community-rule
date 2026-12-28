/**
 * Phone sizes of the branded emails, for the head of the message. They have to
 * beat the inline styles, which mail apps that drop this block still follow.
 * The classes go on the header and body cells, the heading and the button.
 */
export const MAIL_PHONE_STYLE = `<style>
@media only screen and (max-width:480px) {
  .mail-side { padding-left:20px !important; padding-right:20px !important; }
  .mail-heading { font-size:28px !important; line-height:36px !important; }
  .mail-button { display:block !important; text-align:center !important; }
}
</style>`;
