# Ewé àti Ifá

A phone-first app (plain HTML, CSS and JS) with a herbal guide and safety checks, a study tray for the 256 Odù, a guide to Ọ̀rúnmìlà and the òrìṣà, and consultation requests sent through WhatsApp.

Run: `python3 -m http.server 8080` in the repository root, then open http://localhost:8080/ifa/

## Before public release
- Set your practice name and WhatsApp number in `PRACTICE` at the top of `data.js`.
- Have a babaláwo or ìyánífá review the Odù themes, òrìṣà entries and Yoruba spelling, and a pharmacist review the herbs. All of that text is in `data.js`.
- Requests are stored only on the visitor's device. There is no server, payment or practitioner login.
