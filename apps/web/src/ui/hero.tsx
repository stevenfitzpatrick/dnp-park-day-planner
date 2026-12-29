import type { ReactNode } from "react";

const sizes = {
  home: "min-h-[284px] [--castle-x:calc(100%_+_50px)] [--castle:158px] [--hills:960px] [--horizon:150px] desk:min-h-[480px] desk:[--castle-x:min(50%_+_18rem,100%_+_120px)] desk:[--castle:405px] desk:[--hills:1440px] desk:[--horizon:240px]",
  page: "min-h-[176px] [--castle-x:calc(100%_+_44px)] [--castle:128px] [--hills:760px] [--horizon:96px] desk:min-h-[256px] desk:[--castle-x:min(50%_+_24rem,100%_+_60px)] desk:[--castle:225px] desk:[--hills:1080px] desk:[--horizon:130px]",
};

export function Hero({ size, children }: { size: keyof typeof sizes; children: ReactNode }) {
  return (
    <div className={`gutter relative pb-(--horizon) text-white ${sizes[size]}`}>
      <div aria-hidden="true" className="scene absolute inset-0 -z-10" />
      <div className="space-y-1 pt-3 desk:max-w-[36rem] desk:space-y-2 desk:pt-8">{children}</div>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Hero size="page">
      <h1 className="pr-24 font-bold text-3xl desk:text-5xl">{title}</h1>
      {children && <p className="pr-28 text-pretty desk:pr-0">{children}</p>}
    </Hero>
  );
}

export function PageBody({ children }: { children: ReactNode }) {
  return <div className="gutter space-y-4 pb-8 desk:space-y-6 desk:pb-12">{children}</div>;
}
