export interface WhoRunsItPerson {
  id: string;
  name: string;
  bio: string;
  image: string;
  imageAlt: string;
}

export interface WhoRunsItProps {
  className?: string;
  /** Replaces the Workshops heading, as Press does. */
  title?: string;
  /** Where the button goes. Without it, down to the form on Workshops. */
  buttonHref?: string;
  /** Replaces the two facilitators, as Press does. */
  people?: WhoRunsItPerson[];
  /** Keeps the shape at the left edge below 1024 too, as Press does. */
  isShapeLeft?: boolean;
}
