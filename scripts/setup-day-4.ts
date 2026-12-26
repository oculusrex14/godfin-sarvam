import { approvedAudio } from "../src/lib/day-4-audio";
import { agentConfig } from "../src/lib/day-4-session";

const instructions = `Create a dedicated English Voice Agent named Diallo in your workspace.
Choose a built-in voice, set the shortest available maximum call length (aim for one minute),
leave greetings enabled and omit tools, transfers, public widgets and phone numbers.

Greeting
Who still needs these backups, and for how long?

Instructions
You are Diallo, GODFIN’s family voice companion. Speak briefly in natural English. Only discuss the family’s shared cloud storage. If the duration is unclear, first ask who needs the backups and until when. One family member needs their backups until exams in four months. When you hear that, respond in one short turn. Say “Keep the monthly plan for four months. At eight hundred and thirty rupees a month, that’s three thousand three hundred and twenty rupees. You’d spend four thousand nine hundred and eighty rupees less than the annual offer. Keep the files and check with everyone after exams.” The annual offer costs eight thousand three hundred rupees. Never delete, cancel, or change anything. Never ask for personal details or claim to have changed anything.

Save a committed version. Set SARVAM_VOICE_API_KEY from Voice Agents Settings. Set SARVAM_ORG_ID, SARVAM_WORKSPACE_ID and SARVAM_AGENT_ID
in the local server configuration. Optionally pin SARVAM_AGENT_VERSION.`;

async function check() {
  console.log(instructions);
  for (const action of ["turn", "dub"] as const) {
    const { pcm } = await approvedAudio(action);
    console.log(`Verified ${action} audio · ${pcm.length / 32000} s · mono PCM16 at 16 kHz`);
  }
  agentConfig(process.env);
  if (!process.env.SARVAM_VOICE_API_KEY?.trim() || !process.env.SARVAM_API_KEY?.trim()) throw Error("key");
  console.log("Key presence and ID formats checked locally. Access and version availability remain untested.");
}

check().catch(() => {
  console.error("Setup incomplete. Check both approved WAV files and the server key and ID settings.");
  process.exitCode = 1;
});
