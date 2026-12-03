import { Injectable, Logger } from '@nestjs/common';

/** Delivers one-time codes. Add a real SMS provider by implementing this and binding it in AuthModule. */
export abstract class OtpSender {
  abstract send(phone: string, code: string): Promise<void>;
}

/** Development only: prints the code in the server terminal. Refused in production at startup. */
@Injectable()
export class ConsoleOtpSender extends OtpSender {
  private readonly logger = new Logger('OTP');

  async send(phone: string, code: string): Promise<void> {
    this.logger.warn(
      `Code for ${phone}: ${code} (development sender, nothing was sent)`,
    );
  }
}
