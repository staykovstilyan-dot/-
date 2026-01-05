
import { Subtitle } from "../types";

/**
 * В реална Flutter среда бихме използвали ffmpeg_kit_flutter.
 * Тук генерираме командите за обработка.
 */

export function generateSrt(subtitles: Subtitle[]): string {
  return subtitles.map((sub, index) => {
    const formatTime = (seconds: number) => {
      const date = new Date(0);
      date.setSeconds(seconds);
      const hours = Math.floor(seconds / 3600).toString().padStart(2, '0');
      const minutes = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
      const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
      const ms = Math.floor((seconds % 1) * 1000).toString().padStart(3, '0');
      return `${hours}:${minutes}:${secs},${ms}`;
    };
    return `${index + 1}\n${formatTime(sub.start)} --> ${formatTime(sub.end)}\n${sub.text}\n`;
  }).join('\n');
}

export function getFFmpegBurnCommand(videoName: string, srtName: string, outputName: string): string {
  // TikTok Style: 
  // Alignment=2 (Долу център)
  // BorderStyle=3 (Плътен заден фон - много модерен за Captions приложения)
  // FontSize=24-32 в зависимост от резолюцията
  // FontName=Impact или Arial (Impact е класика за мемета и социални мрежи)
  const style = "force_style='Alignment=2,FontSize=28,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=3,Outline=1,Shadow=1,MarginV=60,FontName=Impact,Charset=204'";
  
  // Charset=204 е за кирилица в някои версии на FFmpeg/libass
  return `ffmpeg -i ${videoName} -vf "subtitles=${srtName}:${style}" -c:a copy ${outputName}`;
}

export async function extractAudioSim(videoFile: File): Promise<Blob> {
  // Симулация на извличане на аудио. 
  // В реално мобилно приложение: ffmpeg -i input.mp4 -vn -acodec libmp3lame -q:a 2 output.mp3
  return videoFile;
}
